const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const STOPS = [
  [22, 92], [84, 80], [146, 87], [208, 68], [270, 56], [332, 40],
];

/** A walker on the road from A1 to C2, standing at the learner's measured
 * level. It moves only when the level does. */
export default function LevelPath({ level }: { level?: string | null }) {
  const at = LEVELS.indexOf(level ?? "");
  const [x, y] = STOPS[Math.max(at, 0)];

  return (
    <svg
      viewBox="0 0 354 112"
      className="h-28 w-auto shrink-0"
      role="img"
      aria-label={at >= 0 ? `Your level is ${LEVELS[at]}, on the path from A1 to C2` : "The path from A1 to C2"}
    >
      <path
        d="M22 92C50 92 56 80 84 80S118 87 146 87 180 70 208 68 244 62 270 56 308 40 332 40"
        fill="none"
        className="stroke-road"
        strokeWidth="9"
        strokeLinecap="round"
      />
      {STOPS.map(([cx, cy], i) => (
        <g key={LEVELS[i]}>
          <circle cx={cx} cy={cy} r="6" fill={i <= at ? "#d9432f" : "#ffffff"} stroke="#17303a" strokeWidth="2" />
          <text x={cx} y={cy + 18} textAnchor="middle" fontSize="11" fontWeight="700" className="fill-sky-ink">
            {LEVELS[i]}
          </text>
        </g>
      ))}
      {at >= 0 ? (
        <g transform={`translate(${x} ${y - 4})`}>
          <path d="M-4-12V0M4-12V0" stroke="#17303a" strokeWidth="4" strokeLinecap="round" />
          <path d="M-7-30h14v19H-7z" fill="#d9432f" />
          <circle cy="-38" r="8" fill="#b87849" />
          <path d="M-9-39a9 9 0 0 1 18 0q-7-5-18 0z" fill="#2a1a16" />
        </g>
      ) : null}
    </svg>
  );
}
