import { useEffect, useState } from "react";
import { useSettingsStore, type ColourMode } from "../store/settingsStore";

export interface DayTime {
  /** The number the 3D world uses for its sky. */
  index: number;
  name: "morning" | "day" | "afternoon" | "sunset" | "night";
  greeting: string;
  dark: boolean;
}

const TIMES: DayTime[] = [
  { index: 0, name: "morning", greeting: "Good morning", dark: false },
  { index: 1, name: "day", greeting: "Hello", dark: false },
  { index: 2, name: "afternoon", greeting: "Good afternoon", dark: false },
  { index: 3, name: "sunset", greeting: "Good evening", dark: true },
  { index: 4, name: "night", greeting: "Good evening", dark: true },
];

function timeAt(hour: number, mode: ColourMode): DayTime {
  const now = TIMES[hour >= 5 && hour < 10 ? 0 : hour >= 10 && hour < 15 ? 1 : hour >= 15 && hour < 17 ? 2 : hour >= 17 && hour < 19 ? 3 : 4];
  // Only the colours are fixed by the setting; the greeting stays true.
  if (mode === "light" && now.dark) return { ...TIMES[1], greeting: now.greeting };
  if (mode === "dark" && !now.dark) return { ...TIMES[4], greeting: now.greeting };
  return now;
}

/** The time of day that colours the learner's screens. */
export function useDayTime(): DayTime {
  const mode = useSettingsStore((s) => s.colourMode);
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const timer = setInterval(() => setHour(new Date().getHours()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return timeAt(hour, mode);
}
