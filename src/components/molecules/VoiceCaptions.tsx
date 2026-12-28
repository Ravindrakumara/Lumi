import type { VoiceConversationPhase } from "../../hooks/useVoiceConversation";

const PHASE_TEXT: Record<VoiceConversationPhase, string> = {
  idle: "",
  listening: "Listening…",
  transcribing: "Working out what you said…",
  responding: "Lumi is replying…",
};

/** A small status line over the conversation during voice mode. What was
 * heard and what Lumi says are already in the chat thread. */
export default function VoiceCaptions({ phase }: { phase: VoiceConversationPhase }) {
  const status = PHASE_TEXT[phase];
  if (!status) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center p-3">
      <span className="rounded-full bg-black/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm dark:bg-white/15">
        {status}
      </span>
    </div>
  );
}
