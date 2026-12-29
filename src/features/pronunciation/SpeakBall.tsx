import { useMemo, useRef, type RefObject } from "react";
import LightBall from "../assessment/scene/LightBall";

interface SpeakBallProps {
  /** How loud the learner is, 0 to 1. */
  levelRef: RefObject<number>;
  /** Lumi's own voice while Lumi says the words. */
  lumiRef: RefObject<number>;
  recording: boolean;
  /** Lumi is checking the recording. */
  busy: boolean;
  onClick: () => void;
}

/** The Lumi ball from Talk, as the button that records the learner. It is dark
 * until pressed, moves with the voice, and glows while Lumi checks. */
export default function SpeakBall({ levelRef, lumiRef, recording, busy, onClick }: SpeakBallProps) {
  const now = useRef({ recording, busy });
  now.current = { recording, busy };
  const light = useMemo<RefObject<number>>(
    () => ({
      get current() {
        if (now.current.busy) return 0.15;
        return now.current.recording ? Math.max(0.12, levelRef.current ?? 0) : lumiRef.current ?? 0;
      },
    }),
    [levelRef, lumiRef]
  );

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-label={recording ? "Stop and check" : busy ? "Lumi is checking" : "Start speaking"}
      className="hm-speak"
    >
      <LightBall levelRef={light} />
    </button>
  );
}
