import { useState } from "react";

/** Lumi is for learners from 5 years. */
const YOUNGEST = 5;
const OLDEST = 120;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SELECT =
  "min-h-12 min-w-0 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-ink-700 dark:bg-ink-800 dark:text-ink-100";

/** "2014-05-31", or "" for a day that does not exist. */
function written(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.toISOString().slice(0, 10) : "";
}

interface BirthDateFieldProps {
  /** "2014-05-31" or empty. */
  value: string;
  /** Empty until all three are chosen and the day exists. */
  onChange: (value: string) => void;
  /** Starts the ids, so two fields can be on one page. */
  id: string;
}

/** Day, month and year as three lists: easier than a calendar for a year long ago. */
export default function BirthDateField({ value, onChange, id }: BirthDateFieldProps) {
  const [parts, setParts] = useState(() => {
    const [year, month, day] = value.split("-").map(Number);
    return { day: day || 0, month: month || 0, year: year || 0 };
  });
  const now = new Date().getFullYear();
  const complete = Boolean(parts.day && parts.month && parts.year);

  function choose(part: keyof typeof parts, chosen: string) {
    const next = { ...parts, [part]: Number(chosen) };
    setParts(next);
    onChange(next.day && next.month && next.year ? written(next.year, next.month, next.day) : "");
  }

  const lists = [
    { part: "day", name: "Day", options: Array.from({ length: 31 }, (_, i) => [i + 1, String(i + 1)]) },
    { part: "month", name: "Month", options: MONTHS.map((name, i) => [i + 1, name]) },
    { part: "year", name: "Year", options: Array.from({ length: OLDEST - YOUNGEST + 1 }, (_, i) => [now - YOUNGEST - i, String(now - YOUNGEST - i)]) },
  ] as const;

  return (
    <div className="w-full">
      <div className="grid w-full grid-cols-[1fr_1.5fr_1.2fr] gap-2" role="group" aria-label="Your birth date">
        {lists.map(({ part, name, options }) => (
          <select
            key={part}
            id={`${id}-${part}`}
            aria-label={name}
            className={SELECT}
            value={parts[part] || ""}
            onChange={(e) => choose(part, e.target.value)}
          >
            <option value="">{name}</option>
            {options.map(([number, label]) => (
              <option key={number} value={number}>
                {label}
              </option>
            ))}
          </select>
        ))}
      </div>
      {complete && !written(parts.year, parts.month, parts.day) ? (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700 dark:text-red-300">
          This day does not exist. Please check it.
        </p>
      ) : null}
    </div>
  );
}
