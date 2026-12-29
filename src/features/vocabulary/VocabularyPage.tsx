import { useQuery } from "@tanstack/react-query";
import { SpeakerWaveIcon, StopIcon } from "@heroicons/react/24/solid";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { lessonsApi } from "../../api/lessonsApi";
import Button from "../../components/atoms/Button";
import PageHeader from "../../components/atoms/PageHeader";
import Spinner from "../../components/atoms/Spinner";
import { useVoicePlayback } from "../../hooks/useVoicePlayback";
import type { VocabularyWord } from "../../types";

const NOTE = "text-[15px] text-slate-600 dark:text-ink-400";
const ACCENTS = [
  ["uk", "UK", "British"],
  ["us", "US", "American"],
] as const;

/** Plays the stored sound of one word at a time. */
function useWordSound(onError: (message: string) => void) {
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);

  function stop() {
    turn.current += 1;
    audio.current?.pause();
    audio.current = null;
    setPlaying(null);
  }
  useEffect(
    () => () => {
      turn.current += 1;
      audio.current?.pause();
    },
    []
  );

  async function play(word: string, accent: "uk" | "us") {
    stop();
    const mine = turn.current;
    setPlaying(`${word} ${accent}`);
    try {
      const url = URL.createObjectURL(await lessonsApi.wordSound(word, accent));
      if (mine === turn.current) {
        const sound = new Audio(url);
        audio.current = sound;
        await new Promise<void>((done, failed) => {
          sound.onended = sound.onpause = () => done();
          sound.onerror = () => failed(new Error("sound"));
          sound.play().catch(failed);
        });
      }
      URL.revokeObjectURL(url);
    } catch {
      if (mine === turn.current) onError("The sound could not be played. Please try again.");
    }
    if (mine === turn.current) setPlaying(null);
  }

  return { playing, play, stop };
}

function SoundButton({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  const Icon = on ? StopIcon : SpeakerWaveIcon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={on ? "Stop" : label}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
        on
          ? "bg-brand-500 text-white"
          : "bg-brand-50 text-brand-500 hover:bg-brand-100 dark:bg-ink-800 dark:hover:bg-ink-700"
      }`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

export default function VocabularyPage() {
  const { data: words, isLoading, isError } = useQuery({ queryKey: ["vocabulary"], queryFn: lessonsApi.vocabulary });
  const [problem, setProblem] = useState("");
  const [sentence, setSentence] = useState<string | null>(null);
  const { speak, stop: stopSentence, isSpeaking } = useVoicePlayback({ onQuotaExceeded: setProblem });
  const sound = useWordSound(setProblem);

  function sayWord(word: string, accent: "uk" | "us") {
    setProblem("");
    stopSentence();
    if (sound.playing === `${word} ${accent}`) sound.stop();
    else sound.play(word, accent);
  }

  function saySentence({ word, example }: VocabularyWord) {
    setProblem("");
    sound.stop();
    if (isSpeaking && sentence === word) return stopSentence();
    setSentence(word);
    speak(example);
  }

  if (isLoading) return <Spinner />;

  return (
    <div className="flex flex-col gap-[18px]">
      <PageHeader
        title="Your words"
        subtitle="Words from the lessons you have done. Press UK or US to hear a word clearly, then slowly."
      />
      {problem ? (
        <p role="alert" className="rounded-xl bg-[#fff3d0] px-4 py-3 text-[15px] font-bold text-[#7c2d12]">
          {problem}
        </p>
      ) : null}

      {isError ? (
        <p role="alert" className={NOTE}>
          Your words could not be loaded. Please try again.
        </p>
      ) : !words?.length ? (
        <div className="flex flex-col items-start gap-4">
          <p className={NOTE}>You have no words yet. Do a lesson, and its words will be here.</p>
          <Link to="/lessons">
            <Button>See your lessons</Button>
          </Link>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {words.map((item) => (
            <li
              key={item.word}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-[18px] dark:border-ink-700 dark:bg-ink-900"
            >
              <div>
                <h2 className="break-words font-display text-[22px] font-extrabold leading-tight text-ink-900 dark:text-ink-100">
                  {item.word}
                </h2>
                {item.say ? (
                  <p className="text-[15px] text-slate-600 dark:text-ink-400">
                    Say: <b className="text-ink-900 dark:text-ink-100">{item.say}</b>
                  </p>
                ) : null}
              </div>

              {item.uk ? (
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {ACCENTS.map(([accent, short, long]) => (
                    <div key={accent} className="flex items-center gap-2">
                      <SoundButton
                        on={sound.playing === `${item.word} ${accent}`}
                        label={`Hear ${item.word} in ${long} English`}
                        onClick={() => sayWord(item.word, accent)}
                      />
                      <span className="text-[15px] leading-tight text-ink-900 dark:text-ink-100">
                        <b className="block text-[13px] text-slate-600 dark:text-ink-400">{short}</b>
                        {/* System fonts have every dictionary symbol; Lumi's own font does not. */}
                        <span className="font-[system-ui,'DejaVu_Sans',sans-serif]">/{item[accent]}/</span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {item.example ? (
                <div className="flex items-center gap-2">
                  <SoundButton
                    on={isSpeaking && sentence === item.word}
                    label="Hear the sentence"
                    onClick={() => saySentence(item)}
                  />
                  <p className="text-[15px] leading-relaxed text-ink-900 dark:text-ink-100">{item.example}</p>
                </div>
              ) : null}
              <p className="text-sm leading-relaxed text-slate-600 dark:text-ink-400">{item.meaning}</p>
              <Link
                to={`/lessons/${item.lesson_id}`}
                className="mt-auto text-[13px] font-bold text-brand-700 hover:underline dark:text-live-500"
              >
                {item.cefr_level ? `${item.cefr_level} · ` : ""}
                {item.lesson_title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
