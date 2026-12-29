import { useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import { voiceApi } from "../api/voiceApi";
import { useMyVoice } from "./useMyProfile";
import { useSettingsStore } from "../store/settingsStore";

function cleanSpokenText(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "I have included a code block on screen.")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_~>|]+/g, "")
    // Emojis would otherwise be read out by name ("light bulb").
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Speech is made a piece at a time so it can start while the rest is still
// being generated: the first sentence alone, then a few sentences together.
const CHUNK_CHARS = 220;

function splitForSpeech(text: string): string[] {
  const [first, ...rest] = text.match(/.+?(?:[.!?]+(?=\s|$)|$)/g) ?? [text];
  const chunks = [first.trim()];
  let current = "";
  for (const sentence of rest) {
    if (current && current.length + sentence.length > CHUNK_CHARS) {
      chunks.push(current.trim());
      current = "";
    }
    current += sentence;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

const LEVELS_PER_SECOND = 30;

/** How loud each moment of a spoken clip is, 0-1. Read from a copy of the
 * sound, so measuring can never disturb or silence the playback itself. */
async function measureLoudness(blob: Blob): Promise<number[]> {
  const decoder = new OfflineAudioContext(1, 1, 22050);
  const samples = (await decoder.decodeAudioData(await blob.arrayBuffer())).getChannelData(0);
  const step = Math.floor(22050 / LEVELS_PER_SECOND);
  const levels: number[] = [];
  for (let start = 0; start < samples.length; start += step) {
    const end = Math.min(start + step, samples.length);
    let sum = 0;
    for (let i = start; i < end; i++) sum += samples[i] * samples[i];
    levels.push(Math.sqrt(sum / (end - start)));
  }
  const loudest = Math.max(...levels, 0.001);
  return levels.map((level) => level / loudest);
}

interface UseVoicePlaybackOptions {
  /** Fired when the backend rejects with 429 (daily voice quota reached) -
   * deliberately NOT treated the same as "server unreachable": falling
   * back to the browser's own TTS on a quota block would silently defeat
   * the whole point of the quota. */
  onQuotaExceeded?: (message: string) => void;
}

/** Plays assistant text via the backend's TTS engines (see /api/tts).
 * Falls back to the browser's built-in speechSynthesis only if our own
 * server is unreachable - that server already has its own offline
 * (pyttsx3) fallback for "no internet", so this is a last resort, not
 * the primary offline path.
 *
 * speak() resolves only once playback has actually FINISHED (not once it
 * has started - audio.play()'s own promise resolves on start, which is
 * the wrong signal here) - useVoiceConversation's hands-free loop needs
 * this to know when it's safe to start listening again, so it doesn't
 * pick up the assistant's own voice as the next thing to transcribe.
 *
 * stop() exists because a learner must always be able to cut the
 * assistant off mid-sentence - without it a long reply traps them until
 * it finishes. */
export function useVoicePlayback({ onQuotaExceeded }: UseVoicePlaybackOptions = {}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  // Lets an in-flight speak() know it was cancelled while it was still
  // waiting on the network, so it never starts playing after a stop().
  const generationRef = useRef(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  // Live 0-1 loudness of the assistant's voice, for animations. A ref for the
  // same reason as useVoiceConversation's levelRef: it changes every frame.
  const levelRef = useRef(0);
  const voiceMode = useSettingsStore((s) => s.voiceMode);
  const voiceName = useMyVoice();

  const stop = useCallback(() => {
    generationRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  // Never let audio outlive the screen that started it.
  useEffect(() => stop, [stop]);

  const speak = useCallback(
    async (text: string): Promise<void> => {
      const spokenText = cleanSpokenText(text || "");
      if (!spokenText) return;

      stop();
      const generation = generationRef.current;
      setIsSpeaking(true);

      const chunks = splitForSpeech(spokenText);
      const fetchChunk = (index: number) => {
        const request = voiceApi.synthesize(chunks[index], voiceName, voiceMode);
        request.catch(() => {}); // reported where it is awaited
        return request;
      };
      let played = 0;

      try {
        let pending = fetchChunk(0);
        while (played < chunks.length) {
          const blob = await pending;
          if (generation !== generationRef.current) return; // stopped while fetching
          // Ask for the next piece while this one is playing.
          if (played + 1 < chunks.length) pending = fetchChunk(played + 1);
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audioRef.current = audio;
          urlRef.current = url;

          let loudness: number[] | null = null;
          measureLoudness(blob).then(
            (levels) => (loudness = levels),
            () => {} // the steady value below is used instead
          );
          let frame = 0;
          const follow = () => {
            levelRef.current = loudness ? (loudness[Math.floor(audio.currentTime * LEVELS_PER_SECOND)] ?? 0) : 0.5;
            frame = requestAnimationFrame(follow);
          };
          audio.addEventListener("playing", () => (frame ||= requestAnimationFrame(follow)));

          await new Promise<void>((resolve) => {
            const finish = () => {
              cancelAnimationFrame(frame);
              levelRef.current = 0;
              if (urlRef.current === url) {
                URL.revokeObjectURL(url);
                urlRef.current = null;
              }
              resolve();
            };
            audio.addEventListener("ended", finish, { once: true });
            audio.addEventListener("error", finish, { once: true });
            audio.addEventListener("pause", finish, { once: true }); // stop()
            audio.play().catch(() => finish());
          });
          if (generation !== generationRef.current) return;
          played += 1;
        }
      } catch (err) {
        if (isAxiosError(err) && err.response?.status === 429) {
          onQuotaExceeded?.(err.response.data?.error || "You've reached your daily voice limit.");
          return;
        }

        // Genuine "can't reach our own server" case - last-resort fallback.
        if (generation === generationRef.current && window.speechSynthesis) {
          await new Promise<void>((resolve) => {
            const utterance = new SpeechSynthesisUtterance(chunks.slice(played).join(" "));
            utterance.lang = "en-US";
            utterance.addEventListener("end", () => resolve(), { once: true });
            utterance.addEventListener("error", () => resolve(), { once: true });
            window.speechSynthesis.cancel();
            levelRef.current = 0.5; // the browser's own voice cannot be measured
            window.speechSynthesis.speak(utterance);
          });
          levelRef.current = 0;
        }
      } finally {
        if (generation === generationRef.current) setIsSpeaking(false);
      }
    },
    [voiceName, voiceMode, onQuotaExceeded, stop]
  );

  return { speak, stop, isSpeaking, levelRef };
}
