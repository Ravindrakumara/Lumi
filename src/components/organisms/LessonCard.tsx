import {
  BookOpenIcon,
  ChatBubbleLeftRightIcon,
  CheckIcon,
  PencilSquareIcon,
  SpeakerWaveIcon,
  StarIcon,
} from "@heroicons/react/24/solid";
import type { LessonSummary } from "../../types";

const TOPICS: Record<string, { label: string; Icon: typeof BookOpenIcon }> = {
  grammar: { label: "Grammar", Icon: PencilSquareIcon },
  vocabulary: { label: "Words", Icon: BookOpenIcon },
  function: { label: "Everyday talk", Icon: ChatBubbleLeftRightIcon },
  pronunciation: { label: "Pronunciation", Icon: SpeakerWaveIcon },
  skills: { label: "Skills", Icon: StarIcon },
};

export function topicOf(lesson: LessonSummary) {
  return TOPICS[lesson.topic] ?? { label: lesson.topic, Icon: BookOpenIcon };
}

interface LessonCardProps {
  lesson: LessonSummary;
  onStart: (lessonId: string) => void;
}

/** One lesson the learner can open: to start, or finished. */
export default function LessonCard({ lesson, onStart }: LessonCardProps) {
  const { label, Icon } = topicOf(lesson);
  const done = lesson.is_completed;
  const StopIcon = done ? CheckIcon : Icon;

  return (
    <li className="flex gap-4 pb-3 last:pb-0">
      <span
        aria-hidden="true"
        className={`mt-3 flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full ${done ? "bg-brand-500 text-white" : "bg-sky text-sky-ink"}`}
      >
        <StopIcon className="h-5 w-5" />
      </span>
      <button
        type="button"
        onClick={() => onStart(lesson.id)}
        className="flex min-w-0 flex-1 items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md focus-visible:outline-3 focus-visible:outline-brand-500 dark:border-ink-700 dark:bg-ink-900 dark:hover:border-brand-500"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-display text-[17px] font-bold leading-snug text-ink-900 dark:text-ink-100">
            {lesson.title}
          </span>
          <span className="mt-0.5 block text-[14px] leading-snug text-slate-600 dark:text-ink-400">
            {lesson.description}
          </span>
          <span className="mt-1.5 block text-[13px] text-slate-500 dark:text-ink-400">
            {lesson.cefr_level ? `${lesson.cefr_level} · ` : ""}
            {label} · {lesson.duration_minutes} min · {lesson.exercise_count} questions
          </span>
        </span>
        <span
          className={`shrink-0 text-[14px] font-bold ${done ? "text-slate-600 dark:text-ink-400" : "text-brand-600 dark:text-brand-100"}`}
        >
          {done ? `${lesson.score}/${lesson.max_score}` : "Start →"}
        </span>
      </button>
    </li>
  );
}
