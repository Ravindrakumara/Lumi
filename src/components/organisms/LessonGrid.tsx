import { LockClosedIcon } from "@heroicons/react/24/solid";
import type { LessonSummary } from "../../types";
import LessonCard from "./LessonCard";

interface LessonGridProps {
  lessons: LessonSummary[];
  /** Already shown large above the list. */
  nextId?: string;
  onStart: (lessonId: string) => void;
}

function Heading({ id, title, count }: { id: string; title: string; count: string }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h2 id={id} className="font-display text-[21px] font-extrabold text-ink-900 dark:text-ink-100">
        {title}
      </h2>
      <span className="text-[14px] text-slate-600 dark:text-ink-400">{count}</span>
    </div>
  );
}

/** Lessons to start come first, then finished ones; locked ones stay apart at the bottom. */
export default function LessonGrid({ lessons, nextId, onStart }: LessonGridProps) {
  if (!lessons.length) {
    return <p className="text-sm text-slate-600 dark:text-ink-400">No lessons for this level yet.</p>;
  }
  const open = lessons.filter((lesson) => !lesson.is_locked);
  const toStart = open.filter((lesson) => !lesson.is_completed && lesson.id !== nextId);
  const finished = open.filter((lesson) => lesson.is_completed);
  const locked = lessons.filter((lesson) => lesson.is_locked);

  return (
    <div className="flex flex-col gap-8">
      {toStart.length ? (
        <section aria-labelledby="lessons-start">
          <Heading id="lessons-start" title="You can also start" count={`${toStart.length}`} />
          <ul>
            {toStart.map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} onStart={onStart} />
            ))}
          </ul>
        </section>
      ) : null}
      {finished.length ? (
        <section aria-labelledby="lessons-finished">
          <Heading id="lessons-finished" title="Finished" count={`${finished.length} of ${lessons.length} done`} />
          <ul>
            {finished.map((lesson) => (
              <LessonCard key={lesson.id} lesson={lesson} onStart={onStart} />
            ))}
          </ul>
        </section>
      ) : null}
      {locked.length ? (
        <section aria-labelledby="lessons-locked" className="border-t border-slate-200 pt-6 dark:border-ink-700">
          <Heading id="lessons-locked" title="Locked for now" count={`${locked.length}`} />
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {locked.map((lesson) => (
              <li key={lesson.id} className="flex items-start gap-3 py-2.5 text-slate-600 dark:text-ink-400">
                <LockClosedIcon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-[15px] font-bold">
                    {lesson.title}
                    {lesson.cefr_level ? `, ${lesson.cefr_level}` : ""}
                  </span>
                  <span className="block text-[13px]">
                    {lesson.locked_reason?.replace("Complete first:", "Opens after") ?? "Not open yet"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
