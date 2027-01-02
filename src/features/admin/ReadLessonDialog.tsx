import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { adminLessonsApi } from "../../api/adminLessonsApi";
import Button from "../../components/atoms/Button";
import Spinner from "../../components/atoms/Spinner";

const HEADING = "font-bold text-slate-900 dark:text-ink-100";

/** The whole lesson with its answers, and the button that shows it to learners. */
export default function ReadLessonDialog({ lessonId, onClose }: { lessonId: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: lesson, isError } = useQuery({
    queryKey: ["admin", "lessons", lessonId, "read"],
    queryFn: () => adminLessonsApi.read(lessonId!),
    enabled: lessonId !== null,
  });
  const publish = useMutation<unknown, AxiosError<{ detail: string }>, boolean>({
    mutationFn: (is_draft) => adminLessonsApi.update(lessonId!, { is_draft }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "lessons"] });
      queryClient.invalidateQueries({ queryKey: ["lessons"] });
      close();
    },
  });

  function close() {
    publish.reset();
    onClose();
  }

  return (
    <Dialog open={lessonId !== null} onClose={close} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl dark:bg-ink-900">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6 text-[15px] leading-relaxed text-slate-700 dark:text-ink-300">
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-ink-100">
              {lesson?.title ?? "Lesson"}
            </DialogTitle>
            {isError ? (
              <p role="alert">This lesson could not be loaded. Please try again.</p>
            ) : !lesson ? (
              <Spinner />
            ) : (
              <>
                <p>{lesson.description}</p>
                <section>
                  <h3 className={HEADING}>Introduction</h3>
                  <p className="whitespace-pre-line">{lesson.introduction}</p>
                </section>
                {(
                  [
                    ["Remember", lesson.key_points],
                    ["Examples", lesson.examples],
                  ] as const
                ).map(([title, lines]) => (
                  <section key={title}>
                    <h3 className={HEADING}>{title}</h3>
                    <ul className="list-disc pl-5">
                      {lines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </section>
                ))}
                <section>
                  <h3 className={HEADING}>Questions ({lesson.exercises.length})</h3>
                  <ol className="mt-2 list-decimal space-y-4 pl-6">
                    {lesson.exercises.map((exercise) => (
                      <li key={exercise.id}>
                        {exercise.type === "listening" || exercise.type === "speaking" ? (
                          <p className="text-sm font-bold">{exercise.type === "listening" ? "Lumi says it, the learner writes the word" : "The learner says it aloud"}</p>
                        ) : null}
                        <p className="text-slate-900 dark:text-ink-100">{exercise.question}</p>
                        {exercise.choices?.length ? <p>Choices: {exercise.choices.join(" / ")}</p> : null}
                        <p>
                          Answer:{" "}
                          <b className="text-slate-900 dark:text-ink-100">
                            {[exercise.correct_answer, ...(exercise.alternative_answers ?? [])].join(" or ")}
                          </b>
                        </p>
                        <p>{exercise.explanation}</p>
                      </li>
                    ))}
                  </ol>
                </section>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 p-4 dark:border-ink-700">
            {publish.error ? (
              <p role="alert" className="mr-auto text-sm text-red-600">
                {publish.error.response?.data?.detail ?? "It could not be saved. Please try again."}
              </p>
            ) : lesson ? (
              <p className="mr-auto text-sm text-slate-600 dark:text-ink-400">
                {lesson.is_draft ? "Draft: learners cannot see it." : "Learners can see this lesson."}
              </p>
            ) : null}
            <Button variant="secondary" onClick={close}>
              Close
            </Button>
            {lesson ? (
              <Button
                variant={lesson.is_draft ? "primary" : "secondary"}
                loading={publish.isPending}
                onClick={() => publish.mutate(!lesson.is_draft)}
              >
                {lesson.is_draft ? "Publish" : "Hide from learners"}
              </Button>
            ) : null}
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
