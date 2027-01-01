import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { lessonsApi } from "../api/lessonsApi";
import { practiceApi, type DayStep, type Practice, type StepKey } from "../api/practiceApi";
import { nextLesson } from "../features/lessons/nextLesson";
import { useDayStore } from "../store/dayStore";
import { useMyProfile } from "./useMyProfile";

export interface TodayStep extends DayStep {
  name: string;
  about: string;
  /** How far the learner is, such as "1 of 3 words". */
  sofar: string;
  skipped: boolean;
}

// The same numbers as in app/practice.py.
const WORDS = 3;
const QUESTIONS = 10;

function describe(key: StepKey, practice: Practice, lesson?: string) {
  const goal = practice.goal_minutes;
  const { share, done } = practice.steps.find((s) => s.key === key)!;
  return {
    review: { name: "Remember", about: "Old words and mistakes come back", sofar: `${Math.min(practice.reviews, practice.reviews_today)} of ${practice.reviews_today}` },
    sounds: { name: "Sounds", about: `Say ${WORDS} words aloud`, sofar: `${Math.min(WORDS, practice.sounds)} of ${WORDS} words` },
    lesson: { name: "Learn", about: done ? "You did your lesson" : (lesson ?? "Repeat a lesson you like"), sofar: `${Math.min(QUESTIONS, practice.answers)} of ${QUESTIONS} questions` },
    skills: { name: "Listen, read, write", about: "Three small tasks at your level", sofar: `${Math.round(share * 3)} of 3` },
    talk: { name: "Talk", about: `Use your English with Lumi for ${goal} minutes`, sofar: `${Math.floor(share * goal)} of ${goal} minutes` },
  }[key];
}

/** The learner's day: its steps, which one is next, and how to get there. */
export function useToday(openTalk: () => void, closeTalk?: () => void) {
  const navigate = useNavigate();
  const { data: profile } = useMyProfile();
  const { data: practice } = useQuery({ queryKey: ["practice"], queryFn: practiceApi.get });
  const { data: lessons } = useQuery({ queryKey: ["lessons", "all"], queryFn: () => lessonsApi.list() });
  const day = useDayStore();

  const lesson = nextLesson(lessons ?? [], profile?.cefr_level);
  const owner = `${profile?.user_id} ${practice?.week.at(-1)?.day}`;
  const mine = day.owner === owner;
  const steps: TodayStep[] = (practice?.steps ?? []).map((step) => ({
    ...step,
    ...describe(step.key, practice!, lesson?.title),
    skipped: mine && !step.done && day.skipped.includes(step.key),
  }));
  const open = steps.filter((s) => !s.done && !s.skipped);
  const at = mine ? steps.find((s) => s.key === day.at) : undefined;

  function go(key: StepKey) {
    day.goTo(owner, key);
    if (key !== "talk") closeTalk?.();
    if (key === "review") navigate("/review");
    else if (key === "sounds") navigate("/pronunciation");
    else if (key === "skills") navigate("/daily");
    else if (key === "lesson") navigate(lesson ? `/lessons/${lesson.id}` : "/lessons");
    else {
      navigate("/");
      openTalk();
    }
  }

  /** On to the next open step, or to the end of the day. */
  function goOn(skipping?: StepKey) {
    if (skipping) day.skip(owner, skipping);
    const next = open.find((s) => s.key !== skipping);
    if (next) go(next.key);
    else {
      day.goTo(owner, null);
      closeTalk?.();
      navigate("/finished");
    }
  }

  return {
    practice,
    lesson,
    steps,
    at,
    next: open.find((s) => s.key !== at?.key),
    done: steps.filter((s) => s.done).length,
    finished: steps.length > 0 && steps.every((s) => s.done),
    /** Nothing left to do today, though the learner may have skipped a step. */
    ended: steps.length > 0 && open.length === 0,
    minutes: Math.round(((steps.length > 4 ? 15 : 13) + (practice?.goal_minutes ?? 5)) / 5) * 5,
    go,
    goOn,
  };
}

export type Today = ReturnType<typeof useToday>;
