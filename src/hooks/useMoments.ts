import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { progressApi } from "../api/progressApi";
import { BANDS } from "../constants/cefr";
import { useMomentStore } from "../store/momentStore";
import type { SmallSteps } from "../api/dailyApi";
import type { Practice } from "../api/practiceApi";

const SHOWN_FOR = 7000;
/** The walk up to a new level takes longer; arriving replaces these words. */
const CLIMB_FOR = 30_000;

export interface Words {
  title: string;
  text: string;
}

interface Success extends Words {
  key: string;
  won?: string[];
  day?: string;
  step?: string;
}

interface Learner {
  id: string | undefined;
  level: string;
  steps: SmallSteps | undefined;
  practice: Practice | undefined;
  /** Every step of today is done. */
  finished: boolean;
}

/** The successes the 3D picture still has to celebrate, one at a time. */
export function useMoments({ id, level, steps, practice, finished }: Learner) {
  const { learners, save } = useMomentStore();
  const { data: achievements } = useQuery({
    queryKey: ["achievements"],
    queryFn: () => progressApi.achievements(),
    enabled: Boolean(id),
  });
  const seen = id ? learners[id] : undefined;
  const today = practice?.week.at(-1)?.day ?? "";
  const [words, setWords] = useState<(Words & { until: number }) | null>(null);

  // On the first visit nothing is new: old successes are not celebrated again.
  useEffect(() => {
    if (!id || seen || !achievements || !practice) return;
    const won = achievements.filter((a) => a.status === "done").map((a) => a.title);
    save(id, { level, won, day: finished ? today : "" });
  }, [id, seen, achievements, practice, level, finished, today, save]);

  const before = seen ? BANDS.indexOf(seen.level) : -1;
  const now = BANDS.indexOf(level);
  // A lower level after a new test is noted quietly.
  useEffect(() => {
    if (id && before > now && now >= 0) save(id, { level });
  }, [id, before, now, level, save]);

  // The first look, and a new level, are noted quietly too.
  const step = steps?.level === level ? `${level}.${steps.done}` : undefined;
  const sameLevel = seen?.step?.startsWith(`${level}.`);
  useEffect(() => {
    if (id && seen && step && !sameLevel) save(id, { step });
  }, [id, seen, step, sameLevel, save]);

  const next = useMemo((): Success | null => {
    // The walk to a new level comes first.
    if (!seen || words || now > before) return null;
    if (finished && today && seen.day !== today)
      return { key: `day ${today}`, title: "You finished today!", text: "Every step is done. See you tomorrow.", day: today };
    if (step && sameLevel && step > seen.step!)
      return { key: step, title: `You reached ${step}!`, text: "One small step higher. Well done!", step };
    const won = (achievements ?? []).filter((a) => a.status === "done" && !seen.won.includes(a.title));
    if (!won.length) return null;
    const titles = won.map((a) => a.title);
    return {
      key: titles.join(),
      title: won.length === 1 ? `You won “${titles[0]}”` : `You won ${won.length} achievements!`,
      text: won.length === 1 ? "Well done!" : titles.join(", "),
      won: titles,
    };
  }, [seen, words, now, before, finished, today, achievements, step, sameLevel]);

  useEffect(() => {
    if (!words) return;
    const timer = setTimeout(() => setWords(null), words.until - Date.now());
    return () => clearTimeout(timer);
  }, [words]);

  const show = (title: string, text: string, time = SHOWN_FOR) => setWords({ title, text, until: Date.now() + time });

  return {
    words,
    next,
    /** Where the learner stood the last time they saw the road. */
    from: before >= 0 ? before : undefined,
    onCheer() {
      if (!id || !seen || !next) return;
      show(next.title, next.text);
      save(id, { won: [...seen.won, ...(next.won ?? [])], day: next.day ?? seen.day, step: next.step ?? seen.step });
    },
    onClimb(arrived: boolean) {
      if (!id) return;
      if (!arrived) return show("Time to climb!", `You are walking up to ${level}.`, CLIMB_FOR);
      show(`You reached ${level}!`, level === "C2" ? "You are at the top of the mountain." : "This is your new place to study.");
      save(id, { level });
    },
  };
}
