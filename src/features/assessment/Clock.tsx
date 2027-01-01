import { useEffect, useMemo, useState } from "react";
import type { PartState } from "../../api/levelTestApi";

const LAST_SECONDS = 60;

/** Seconds left of a part, counted from what the server said last, or null
 * without a clock. A sleeping tab is right again as soon as it wakes up. */
export function useTimeLeft(test: PartState | null): number | null {
  const running = test && !test.result ? test.seconds_left : null;
  // A new answer from the server is a new `test`, so the clock corrects itself.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const endsAt = useMemo(() => (running === null ? null : Date.now() + running * 1000), [test, running]);
  const [, tick] = useState(0);
  useEffect(() => {
    if (endsAt === null) return;
    const timer = setInterval(() => {
      tick((n) => n + 1);
      if (Date.now() >= endsAt) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt]);
  return endsAt === null ? null : Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

/** The time above the task. It is quiet: one message at the last minute, no
 * sound and no red numbers. */
export default function Clock({ left, seconds }: { left: number | null; seconds: number | null }) {
  if (left === null || !seconds) return null;
  const last = left <= LAST_SECONDS;
  return (
    <div className={`lt-clock ${last ? "lt-last" : ""}`}>
      <div>
        <span role="status">{last ? "This is the last minute. Finish your answer." : "Time left"}</span>
        <b role="timer">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </b>
      </div>
      <i aria-hidden="true">
        <i style={{ width: `${(left / seconds) * 100}%` }} />
      </i>
    </div>
  );
}
