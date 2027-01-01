import { BANDS } from "../../constants/cefr";

/** Where each level stands on the line up the mountain. */
const at = (i: number) => ({ x: 22 + i * 63, y: 70 - i * 6 - i * i * 0.9 });

interface LevelLineProps {
  /** 0 = A1 ... 5 = C2. */
  level: number;
  /** How far the learner is towards the next level, 0-1. */
  part: number;
  /** Small steps done inside this level, 0-4. */
  steps: number;
}

/** All six levels on one climbing line, always in view: the signs in the 3D
 * picture leave the screen when the learner walks past them. */
export default function LevelLine({ level, part, steps }: LevelLineProps) {
  const here = at(level);
  const next = at(Math.min(level + 1, BANDS.length - 1));
  const walked = `${BANDS.slice(0, level + 1).map((_, i) => `${at(i).x},${at(i).y}`).join(" ")} ${here.x + (next.x - here.x) * part},${here.y + (next.y - here.y) * part}`;
  return (
    <svg className="hm-levels" viewBox="0 0 360 104" role="img" aria-label={`Your road from A1 to C2. You are at ${BANDS[level]}.`}>
      <polyline points={BANDS.map((_, i) => `${at(i).x},${at(i).y}`).join(" ")} />
      <polyline className="hm-walked" points={walked} />
 {/* The three small steps between this level and the next; the fourth is the next level's door. */}
      {level < BANDS.length - 1
        ? [1, 2, 3].map((n) => (
            <circle
              key={n}
              className={`hm-small ${n <= steps ? "hm-small-done" : ""}`}
              cx={here.x + ((next.x - here.x) * n) / 4}
              cy={here.y + ((next.y - here.y) * n) / 4}
              r={4}
            />
          ))
        : null}
      {BANDS.map((band, i) => (
        <g key={band} className={i === level ? "hm-now" : i < level ? "hm-past" : ""}>
          <circle cx={at(i).x} cy={at(i).y} r={i === level ? 11 : 7} />
          <text x={at(i).x} y={at(i).y + 30}>
            {band}
          </text>
        </g>
      ))}
    </svg>
  );
}
