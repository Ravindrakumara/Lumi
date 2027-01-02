import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { adminLessonsApi, type AdminQuestion } from "../../api/adminLessonsApi";
import Button from "../../components/atoms/Button";
import Spinner from "../../components/atoms/Spinner";
import { problemOf } from "../../utils/problem";

const KINDS: [AdminQuestion["type"], string][] = [
  ["fill_blank", "Fill in the gap"],
  ["multiple_choice", "Choose the answer"],
  ["listening", "Listen, write the missing word"],
  ["speaking", "Say the sentence"],
];
const HELP: Record<string, string> = {
  fill_blank: "Write the sentence with ____ for the missing word.",
  multiple_choice: "One of the choices must be exactly the right answer.",
  listening: "Write the sentence with ____ for the missing word. Lumi says the whole sentence.",
  speaking: "Write the sentence. The learner says it aloud, always at the end of the lesson.",
};

interface Draft {
  id?: string;
  type: AdminQuestion["type"];
  question: string;
  choices: string;
  correct_answer: string;
  alternative_answers: string;
  hint: string;
  explanation: string;
}

const EMPTY: Draft = { type: "fill_blank", question: "", choices: "", correct_answer: "", alternative_answers: "", hint: "", explanation: "" };
const lines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);
const field =
  "mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100";
const label = "block text-sm text-slate-700 dark:text-ink-300";

const toDraft = (q: AdminQuestion): Draft => ({
  id: q.id,
  type: q.type,
  question: q.question,
  choices: (q.choices ?? []).join("\n"),
  correct_answer: q.correct_answer,
  alternative_answers: (q.alternative_answers ?? []).join("\n"),
  hint: q.hint ?? "",
  explanation: q.explanation,
});

/** Add, change, move and remove the questions of one lesson. */
export default function LessonQuestionsDialog({ lessonId, onClose }: { lessonId: string | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: lesson, isError } = useQuery({
    queryKey: ["admin", "lessons", lessonId, "read"],
    queryFn: () => adminLessonsApi.read(lessonId!),
    enabled: lessonId !== null,
    refetchOnWindowFocus: false, // never under the hands of the person who writes
  });
  const [questions, setQuestions] = useState<Draft[]>([]);
  useEffect(() => {
    if (lesson) setQuestions(lesson.exercises.map(toDraft));
  }, [lesson]);

  const save = useMutation({
    mutationFn: () =>
      adminLessonsApi.update(lessonId!, {
        exercises: questions.map((q) => ({ ...q, choices: lines(q.choices), alternative_answers: lines(q.alternative_answers) })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "lessons"] });
      queryClient.invalidateQueries({ queryKey: ["lessons"] });
      close();
    },
  });

  function close() {
    save.reset();
    onClose();
  }
  const change = (at: number, part: Partial<Draft>) => setQuestions((all) => all.map((q, i) => (i === at ? { ...q, ...part } : q)));
  function move(at: number, by: number) {
    setQuestions((all) => {
      const next = [...all];
      [next[at], next[at + by]] = [next[at + by], next[at]];
      return next;
    });
  }

  return (
    <Dialog open={lessonId !== null} onClose={() => {}} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl dark:bg-ink-900">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-6">
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-ink-100">Questions: {lesson?.title ?? ""}</DialogTitle>
            {isError ? (
              <p role="alert">This lesson could not be loaded. Please try again.</p>
            ) : !lesson ? (
              <Spinner />
            ) : (
              <>
                {questions.length ? null : <p className={label}>No questions yet. Learners see the lesson when it has one or more.</p>}
                {questions.map((q, i) => (
                  <fieldset key={q.id ?? `new-${i}`} className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-ink-700">
                    <legend className="px-1 text-sm font-bold text-slate-900 dark:text-ink-100">Question {i + 1}</legend>
                    <label className={label}>
                      Kind
                      <select className={field} value={q.type} onChange={(e) => change(i, { type: e.target.value as Draft["type"] })}>
                        {KINDS.some(([key]) => key === q.type) ? null : <option value={q.type}>{q.type}</option>}
                        {KINDS.map(([key, name]) => (
                          <option key={key} value={key}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className={label}>
                      {q.type === "speaking" ? "Sentence" : "Question"}
                      <textarea rows={2} className={field} value={q.question} onChange={(e) => change(i, { question: e.target.value })} />
                      <small>{HELP[q.type]}</small>
                    </label>
                    {q.type === "multiple_choice" ? (
                      <label className={label}>
                        Choices, one on each line
                        <textarea rows={4} className={field} value={q.choices} onChange={(e) => change(i, { choices: e.target.value })} />
                      </label>
                    ) : null}
                    {q.type === "speaking" ? null : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className={label}>
                          Right answer
                          <input className={field} value={q.correct_answer} onChange={(e) => change(i, { correct_answer: e.target.value })} />
                        </label>
                        {q.type === "multiple_choice" ? null : (
                          <label className={label}>
                            Other right answers, one on each line
                            <textarea rows={1} className={field} value={q.alternative_answers} onChange={(e) => change(i, { alternative_answers: e.target.value })} />
                          </label>
                        )}
                      </div>
                    )}
                    <label className={label}>
                      Explanation, shown after the answer
                      <textarea rows={2} className={field} value={q.explanation} onChange={(e) => change(i, { explanation: e.target.value })} />
                    </label>
                    <label className={label}>
                      Hint (you can leave it empty)
                      <input className={field} value={q.hint} onChange={(e) => change(i, { hint: e.target.value })} />
                    </label>
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button variant="secondary" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move question ${i + 1} up`}>
                        Up
                      </Button>
                      <Button variant="secondary" disabled={i === questions.length - 1} onClick={() => move(i, 1)} aria-label={`Move question ${i + 1} down`}>
                        Down
                      </Button>
                      <Button variant="danger" onClick={() => setQuestions((all) => all.filter((_, n) => n !== i))} aria-label={`Remove question ${i + 1}`}>
                        Remove
                      </Button>
                    </div>
                  </fieldset>
                ))}
                <Button variant="secondary" onClick={() => setQuestions((all) => [...all, EMPTY])}>
                  Add a question
                </Button>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 p-4 dark:border-ink-700">
            {save.isError ? (
              <p role="alert" className="mr-auto text-sm font-medium text-red-700 dark:text-red-300">
                {problemOf(save.error)}
              </p>
            ) : (
              <p className="mr-auto text-sm text-slate-600 dark:text-ink-400">Nothing changes for learners until you save.</p>
            )}
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button disabled={!lesson} loading={save.isPending} onClick={() => save.mutate()}>
              Save the questions
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
