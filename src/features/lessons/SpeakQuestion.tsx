import { MicrophoneIcon, StopIcon } from "@heroicons/react/24/solid";
import { useEffect, useRef, useState } from "react";
import { useAudioRecorder } from "../../hooks/useAudioRecorder";

const LONGEST = 20_000;

/** One sentence said aloud. It stops by itself when the learner is quiet. */
export default function SpeakQuestion({ busy, onSaid, onSkip }: { busy: boolean; onSaid: (sound: Blob) => void; onSkip: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { isRecording, start, stop, isSupported } = useAudioRecorder({
    onError: () => setProblem("Lumi cannot hear you. Allow the microphone in your browser, or go on without speaking."),
    onSilence: () => void finish(),
    silenceMs: 1800,
  });
  useEffect(() => () => clearTimeout(timer.current), []);

  async function finish() {
    clearTimeout(timer.current);
    const said = await stop();
    if (said) onSaid(said.blob);
  }

  async function press() {
    if (isRecording) return finish();
    setProblem(null);
    await start();
    timer.current = setTimeout(() => void finish(), LONGEST);
  }

  const Icon = isRecording ? StopIcon : MicrophoneIcon;
  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="button"
          onClick={press}
          disabled={busy || !isSupported}
          className={`inline-flex min-h-14 items-center gap-3 rounded-full px-7 text-[17px] font-bold text-white transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-60 ${
            isRecording ? "bg-live-600" : "bg-brand-500 hover:bg-brand-600"
          }`}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
          {busy ? "Listening to you…" : isRecording ? "I have finished" : "Speak"}
        </button>
        <button
          type="button"
          onClick={onSkip}
          disabled={busy || isRecording}
          className="min-h-11 text-[16px] font-bold text-brand-600 underline underline-offset-4 disabled:opacity-60 dark:text-brand-100"
        >
          I cannot speak now
        </button>
      </div>
      <p role="status" className="mt-3 text-[15px] text-slate-700 dark:text-ink-400">
        {isRecording ? "Speak now. Lumi stops when you are quiet." : busy ? "This takes a few seconds." : (problem ?? "")}
      </p>
    </div>
  );
}
