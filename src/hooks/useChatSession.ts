import { useMutation, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useEffect, useRef } from "react";
import { chatApi } from "../api/chatApi";
import { useChatStore } from "../store/chatStore";
import { usedUp } from "../utils/plans";
import { useVoicePlayback } from "./useVoicePlayback";

interface UseChatSessionOptions {
  /** Fired when the daily chat quota (not voice quota) is hit - the
   * caller decides what that means for it (e.g. stopping the voice loop,
   * or just showing the upgrade banner). */
  onQuotaExceeded?: () => void;
  /** Asked at reply time whether to speak this reply aloud. A callback,
   * not a boolean, so it always reflects the live mode: the caller flips
   * into voice mode in the same render that the hook runs, and a plain
   * value would be read one render stale. True only for the hands-free
   * voice loop; typing should never be talked at unprompted - text mode
   * offers a speaker button per message instead. */
  shouldSpeak?: () => boolean;
}

/** One conversation, shared by the typed-chat screen and the dedicated
 * Voice Mode screen (see chatStore.ts) - both call this hook so a
 * message sent from either surface shows up in both, and so the
 * send/quota/speak logic exists in exactly one place instead of being
 * duplicated per screen. */
export function useChatSession({ onQuotaExceeded, shouldSpeak }: UseChatSessionOptions = {}) {
  const queryClient = useQueryClient();
  const messages = useChatStore((s) => s.messages);
  const sessionId = useChatStore((s) => s.sessionId);
  const quotaExceeded = useChatStore((s) => s.quotaExceeded);
  const addMessage = useChatStore((s) => s.addMessage);
  const addReply = useChatStore((s) => s.addReply);
  const setQuotaExceeded = useChatStore((s) => s.setQuotaExceeded);

  // Lets sendAndWaitForReply() know when a turn (LLM response AND its
  // spoken playback) has fully finished - the hands-free voice loop
  // needs this so it doesn't start listening again while the assistant
  // is still talking (it would just transcribe its own voice).
  const turnCompleteResolverRef = useRef<(() => void) | null>(null);

  const shouldSpeakRef = useRef(shouldSpeak);
  useEffect(() => {
    shouldSpeakRef.current = shouldSpeak;
  }, [shouldSpeak]);

  const { speak, stop: stopSpeaking, isSpeaking, levelRef: speechLevelRef } = useVoicePlayback({
    onQuotaExceeded: (message) => {
      addMessage({ role: "assistant", text: `🔒 ${message}` });
      setQuotaExceeded(true);
      // Ends the hands-free loop, so the mic does not stay open.
      onQuotaExceeded?.();
    },
  });

  const sendMutation = useMutation({
    mutationFn: ({ text, spoken, unsure }: { text: string; spoken: boolean; unsure?: string[] }) =>
      chatApi.send(text, sessionId, undefined, spoken, unsure),
    onSuccess: async ({ response: responseText, correction }) => {
      // Stored as the model's raw Markdown - ChatBubble escapes and
      // renders it, so nothing here needs to pre-mangle line breaks.
      addReply(responseText, correction);
      // A brand-new conversation only exists once its first turn is
      // stored, so the list has to be refetched or it would not appear
      // until a reload. Also keeps each card's preview and count current.
      queryClient.invalidateQueries({ queryKey: ["chat", "sessions"] });
      if (shouldSpeakRef.current?.()) await speak(responseText);
      // After the voice, so its minutes are counted too.
      queryClient.invalidateQueries({ queryKey: ["practice"] });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
      turnCompleteResolverRef.current?.();
      turnCompleteResolverRef.current = null;
    },
    onError: (err) => {
      // A 429 carries the real "daily limit reached" message in the body -
      // show that instead of a generic failure message.
      const isQuota = usedUp(err);
      // A role play that the plan does not have any more says so itself.
      const closed = isAxiosError(err) && [403, 404].includes(err.response?.status ?? 0) ? err.response?.data?.detail : null;
      const text = isQuota ? `🔒 ${isQuota}` : typeof closed === "string" ? closed : "Sorry, something went wrong. Please try again.";
      addMessage({ role: "assistant", text });
      if (isQuota) {
        setQuotaExceeded(true);
        onQuotaExceeded?.();
      }
      turnCompleteResolverRef.current?.();
      turnCompleteResolverRef.current = null;
    },
  });

  function send(text: string, spoken = false, unsure?: string[]) {
    if (!text.trim() || sendMutation.isPending) return;
    addMessage({ role: "user", text });
    sendMutation.mutate({ text, spoken, unsure });
  }

  /** Same send as typed chat, but resolves only once the reply has been
   * fully spoken - what the hands-free voice loop awaits between turns. */
  function sendAndWaitForReply(text: string, unsure?: string[]): Promise<void> {
    return new Promise((resolve) => {
      turnCompleteResolverRef.current = resolve;
      // Only the hands-free voice loop waits for a reply.
      send(text, true, unsure);
    });
  }

  return {
    messages,
    quotaExceeded,
    isPending: sendMutation.isPending,
    send,
    sendAndWaitForReply,
    /** On-demand playback for the per-message speaker button. */
    speak,
    stopSpeaking,
    isSpeaking,
    /** Live 0-1 loudness of Lumi's voice. */
    speechLevelRef,
  };
}
