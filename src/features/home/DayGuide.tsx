import type { Today } from "../../hooks/useToday";

/** Says which step of the day this is, and takes the learner to the next one. */
export default function DayGuide({ today }: { today: Today }) {
  const { at, steps, next, goOn } = today;
  if (!at) return null;
  return (
    <div className={`hm-guide ${at.done ? "hm-guide-done" : ""}`} role="status">
      <p>
        <b>{at.done ? "Well done!" : `Step ${steps.indexOf(at) + 1} of ${steps.length}: ${at.name}`}</b>
        <span>{at.done ? "This step is finished." : at.sofar}</span>
      </p>
      <button type="button" onClick={() => goOn(at.done ? undefined : at.key)}>
        {!at.done ? "Skip" : next ? `Next: ${next.name}` : "Finish today"}
      </button>
    </div>
  );
}
