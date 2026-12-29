import { SpeakerWaveIcon, StopIcon } from "@heroicons/react/24/solid";
import { isAxiosError } from "axios";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Marked } from "../../api/dailyApi";
import { usedUp } from "../../utils/plans";
import "./daily.css";

/** What the server says, or easy words when it cannot be reached. */
export function problemOf(error: unknown): string {
  const detail = isAxiosError(error) ? error.response?.data?.detail : null;
  return usedUp(error) ?? (typeof detail === "string" ? detail : "Lumi cannot be reached. Please try again.");
}

/** A round button that plays one sound, as often as the learner wants. */
export function Hear({ load, children }: { load: () => Promise<Blob>; children: ReactNode }) {
  const [state, setState] = useState<"still" | "loading" | "playing" | "failed">("still");
  const audio = useRef<HTMLAudioElement | null>(null);
  const kept = useRef<string | null>(null);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      audio.current?.pause();
      if (kept.current) URL.revokeObjectURL(kept.current);
      kept.current = null;
    };
  }, []);

  async function press() {
    if (state === "playing") return audio.current?.pause();
    setState("loading");
    try {
      kept.current ??= URL.createObjectURL(await load());
      if (gone.current) return;
      const sound = new Audio(kept.current);
      audio.current = sound;
      sound.onended = sound.onpause = () => setState("still");
      await sound.play();
      setState("playing");
    } catch {
      if (!gone.current) setState("failed");
    }
  }

  const Icon = state === "playing" ? StopIcon : SpeakerWaveIcon;
  return (
    <div className="dy-hear">
      <button type="button" onClick={press} disabled={state === "loading"}>
        <Icon aria-hidden="true" />
        {state === "playing" ? "Stop" : state === "loading" ? "Please wait…" : children}
      </button>
      {state === "failed" ? <p role="alert">The sound did not play. Please press again.</p> : null}
    </div>
  );
}

interface AskProps {
  question: string;
  /** Null: the learner writes the answer. */
  choices: string[] | null;
  value: string;
  onChange: (value: string) => void;
  /** Given after the answer was checked. */
  marked?: Marked;
  label?: string;
}

/** One question with its answers, and afterwards what was right. */
export function Ask({ question, choices, value, onChange, marked, label }: AskProps) {
  const id = question.replace(/\W+/g, "-").slice(0, 40);
  return (
    <div className="dy-ask">
      <p id={`${id}-q`} className="dy-question">
        {question}
      </p>
      {choices ? (
        <div className="dy-choices" role="group" aria-labelledby={`${id}-q`}>
          {choices.map((choice) => (
            <button
              key={choice}
              type="button"
              aria-pressed={value === choice}
              disabled={Boolean(marked)}
              onClick={() => onChange(choice)}
              className={marked ? (choice === marked.answer ? "right" : choice === value ? "wrong" : "") : ""}
            >
              {choice}
            </button>
          ))}
        </div>
      ) : (
        <input
          id={id}
          aria-label={label ?? "Your answer"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          readOnly={Boolean(marked)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className="dy-input"
        />
      )}
      {marked ? (
        <div className={`dy-marked ${marked.right ? "right" : "wrong"}`} role="status">
          <b>{marked.right ? "Yes, that is right!" : `The right answer: ${marked.answer}`}</b>
          {marked.why ? <p>{marked.why}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
