import type { LessonSummary } from "../../types";

/** What to do now: the next open lesson at the learner's own level, or else
 * the next open one anywhere. A lesson with no questions cannot be done. */
export function nextLesson(lessons: LessonSummary[], level: string | null | undefined) {
  const open = lessons.filter((l) => l.exercise_count > 0 && !l.is_locked && !l.is_completed);
  return open.find((l) => l.cefr_level === level) ?? open[0];
}
