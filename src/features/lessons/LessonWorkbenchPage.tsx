import { ArrowLeftIcon, CheckIcon, StarIcon } from "@heroicons/react/24/solid";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { lessonsApi, type NextLesson } from "../../api/lessonsApi";
import Card from "../../components/atoms/Card";
import Input from "../../components/atoms/Input";
import Spinner from "../../components/atoms/Spinner";
import TextArea from "../../components/atoms/TextArea";
import type { Exercise, ExerciseResult, LessonDetail, LessonProgress } from "../../types";
import type { LearnerOutlet } from "../home/HomePage";
import ClosedFeature from "../../components/molecules/ClosedFeature";
import { Hear, problemOf } from "../daily/parts";
import LessonMentorChat from "./LessonMentorChat";
import SpeakQuestion from "./SpeakQuestion";

interface AnsweredStep {
  exercise: Exercise;
  answer: string;
  result: ExerciseResult;
}

const TASKS: Record<string, string> = {
  fill_blank: "Fill in the gap",
  multiple_choice: "Choose the right answer",
  listening: "Listen, and write the missing word",
  speaking: "Listen, and say this sentence",
};

const MAIN_BUTTON =
  "rounded-full bg-brand-500 px-7 py-3 text-[16px] font-bold text-white transition hover:bg-brand-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50";

function hasTeaching(lesson: LessonDetail) {
  return Boolean(lesson.introduction || lesson.key_points.length || lesson.examples.length);
}

/** What the lesson teaches, before any question is asked. */
function Teaching({ lesson, children }: { lesson: LessonDetail; children: ReactNode }) {
  return (
    <Card padding="none" className="px-6 py-6 sm:px-8">
      {lesson.introduction ? (
        <p className="max-w-[62ch] whitespace-pre-line text-[17px] leading-relaxed text-slate-800 dark:text-ink-100">
          {lesson.introduction}
        </p>
      ) : null}
      {lesson.key_points.length ? (
        <>
          <h2 className="mt-6 font-display text-[20px] font-extrabold first:mt-0">Remember</h2>
          <ul className="mt-2 space-y-2.5">
            {lesson.key_points.map((point) => (
              <li key={point} className="flex gap-3 text-[17px] leading-snug text-slate-800 dark:text-ink-100">
                <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" aria-hidden="true" />
                <span className="min-w-0">{point}</span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {lesson.examples.length ? (
        <>
          <h2 className="mt-6 font-display text-[20px] font-extrabold first:mt-0">Examples</h2>
          <ul className="mt-2 divide-y divide-[#17303a]/10 rounded-2xl bg-road px-5 text-[17px] text-[#17303a]">
            {lesson.examples.map((example) => (
              <li key={example} className="py-3 leading-snug">
                {example}
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <div className="mt-7">{children}</div>
    </Card>
  );
}

/** The server's feedback: a first line that says right or wrong, then why.
 * Its emoji are dropped, the panel's own colour and icon say the same. */
function Feedback({ result }: { result: ExerciseResult }) {
  const lines = result.feedback
    .split("\n")
    .map((line) => line.replace(/^[^\p{L}\p{N}"'(]+/u, "").trim())
    // The answer is already shown above the panel.
    .filter((line) => line && !line.startsWith("You wrote:"));
  return (
    <div
      role="status"
      className={`rounded-2xl px-5 py-4 ${result.is_correct === null ? "bg-slate-100 text-slate-900" : result.is_correct ? "bg-emerald-100 text-emerald-950" : "bg-amber-100 text-amber-950"}`}
    >
      <p className="font-display text-[19px] font-extrabold">{lines[0]}</p>
      {lines.slice(1).map((line, i) => (
        <p key={i} className="mt-1 text-[16px] leading-relaxed">
          {line}
        </p>
      ))}
    </div>
  );
}

/** The question. A gap in it shows what the learner is writing. */
function Question({ exercise, answer }: { exercise: Exercise; answer: string }) {
  const [before, ...rest] = exercise.question.split(/_{2,}/);
  return (
    <>
      <p className="text-[15px] text-slate-600 dark:text-ink-400">{TASKS[exercise.type] ?? "Your turn"}</p>
      {exercise.context ? <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed">{exercise.context}</p> : null}
      <p className="mt-2 font-display text-[25px] font-bold leading-snug text-ink-900 dark:text-ink-100">
        {before}
        {rest.map((part, i) => (
          <span key={i}>
            <span className="mx-1 inline-block min-w-[2.6em] border-b-4 border-brand-500 px-1 text-center text-brand-600 dark:text-brand-100">
              {(rest.length === 1 && answer) || "\u00a0"}
            </span>
            {part}
          </span>
        ))}
      </p>
    </>
  );
}

export default function LessonWorkbenchPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const { guiding } = useOutletContext<LearnerOutlet>();
  // Handed back by the server when this lesson is finished, so the learner
  // continues straight on instead of returning to the catalogue to work
  // out where they had got to.
  const [nextLesson, setNextLesson] = useState<NextLesson | null>(null);
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [progress, setProgress] = useState<LessonProgress | null>(null);
  const [answer, setAnswer] = useState("");
  // What was answered in this visit, so the learner can look back at it.
  const [history, setHistory] = useState<AnsweredStep[]>([]);
  const [lookingAt, setLookingAt] = useState<string | null>(null);
  const [learning, setLearning] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const queryClient = useQueryClient();

  const { data: lesson, isLoading } = useQuery({
    queryKey: ["lesson", lessonId],
    queryFn: () => lessonsApi.detail(lessonId!),
    enabled: Boolean(lessonId),
  });

  const [startError, setStartError] = useState(false);
  const autoStartedRef = useRef(false);

  // "Start next lesson" changes the route param without unmounting this
  // component, so every piece of per-lesson state has to be cleared by
  // hand. Without this the learner would arrive at the new lesson looking
  // at the previous one's finished state, and autoStartedRef would still
  // be true so the new lesson would never start.
  useEffect(() => {
    autoStartedRef.current = false;
    setExercise(null);
    setProgress(null);
    setNextLesson(null);
    setHistory([]);
    setAnswer("");
    setLookingAt(null);
    setHintShown(false);
    setStartError(false);
  }, [lessonId]);

  const startMutation = useMutation({
    mutationFn: () => lessonsApi.start(lessonId!),
    onSuccess: (data) => {
      setProgress(data.progress);
      setExercise(data.exercise);
      // Teach first. Someone coming back halfway goes on with the questions.
      setLearning(hasTeaching(lesson!) && (data.progress.exercises_attempted === 0 || data.progress.is_completed));
    },
    onError: () => setStartError(true),
  });

  // Opening the lesson IS starting it - the card the learner clicked
  // already said "Start lesson", so asking again on arrival was a step
  // that only added a click.
  const startLesson = startMutation.mutate;
  useEffect(() => {
    if (lesson && !progress && !autoStartedRef.current) {
      autoStartedRef.current = true;
      startLesson();
    }
  }, [lesson, progress, startLesson]);

  const submitMutation = useMutation({
    mutationFn: (given: string | Blob) =>
      typeof given === "string" ? lessonsApi.submit(lessonId!, exercise!.id, given) : lessonsApi.speak(lessonId!, exercise!.id, given),
    onSuccess: (data, given) => {
      if (exercise) {
        setHistory((prev) => [...prev, { exercise, answer: typeof given === "string" ? given : "", result: data.result }]);
        setLookingAt(exercise.id); // stay on this question until the feedback has been read
      }
      setProgress(data.progress);
      setExercise(data.next_exercise);
      setNextLesson(data.next_lesson);
      setAnswer("");
      setHintShown(false);
      queryClient.invalidateQueries({ queryKey: ["lessons"] });
      queryClient.invalidateQueries({ queryKey: ["progress"] });
      queryClient.invalidateQueries({ queryKey: ["practice"] });
      queryClient.invalidateQueries({ queryKey: ["achievements"] });
      queryClient.invalidateQueries({ queryKey: ["vocabulary"] });
    },
  });

  if (isLoading) return <Spinner />;
  if (!lesson) return <p className="text-sm text-red-600">Lesson not found.</p>;

  if (!progress) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-8 py-16 text-center">
        {startError ? (
          <>
            <p className="text-sm text-red-600">Couldn't open this lesson.</p>
            <button
              type="button"
              onClick={() => {
                setStartError(false);
                startMutation.mutate();
              }}
              className="rounded-full bg-brand-500 px-7 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-brand-600"
            >
              Try again
            </button>
          </>
        ) : (
          <>
            <Spinner size={26} />
            <p className="text-sm text-slate-500 dark:text-ink-400">Opening {lesson.title}…</p>
          </>
        )}
      </div>
    );
  }

  const total = lesson.exercises.length;
  const answered = new Map(history.map((step) => [step.exercise.id, step]));
  const shown = lookingAt ? answered.get(lookingAt) : undefined;
  const isLatest = shown !== undefined && shown === history.at(-1);
  const finished = exercise === null && total > 0;
  const currentId = shown?.exercise.id ?? exercise?.id;
  const position = lesson.exercises.findIndex((e) => e.id === currentId) + 1;
  const share = progress.max_score > 0 ? progress.score / progress.max_score : 0;
  const stars = share >= 0.9 ? 3 : share >= 0.6 ? 2 : 1;
  const toRepeat = history.filter((step) => step.result.is_correct === false);

  function submit(value: string) {
    if (value.trim() && !submitMutation.isPending) submitMutation.mutate(value);
  }

  let content: ReactNode;
  if (learning || total === 0) {
    content = (
      <Teaching lesson={lesson}>
        {total === 0 ? (
          <p className="text-[16px] text-slate-600 dark:text-ink-400">This lesson has no questions yet.</p>
        ) : (
          <button type="button" className={MAIN_BUTTON} onClick={() => setLearning(false)}>
            {finished ? "Back to my result" : history.length || progress.exercises_attempted ? "Go to the questions →" : "Start the questions →"}
          </button>
        )}
      </Teaching>
    );
  } else if (shown) {
    content = (
      <Card padding="none" className="space-y-5 px-6 py-6 sm:px-8">
        <div>
          <Question exercise={shown.exercise} answer={shown.answer} />
          {shown.answer ? (
            <p className="mt-3 whitespace-pre-line text-[16px] text-slate-700 dark:text-ink-400">
              Your answer: <b className="text-ink-900 dark:text-ink-100">{shown.answer}</b>
            </p>
          ) : null}
        </div>
        <Feedback result={shown.result} />
        <button type="button" autoFocus className={MAIN_BUTTON} onClick={() => setLookingAt(null)}>
          {finished ? "See my result →" : isLatest ? "Next question →" : "Go on →"}
        </button>
      </Card>
    );
  } else if (exercise) {
    const long = exercise.type === "essay" || exercise.type === "conversation";
    content = (
      <Card padding="none" className="px-6 py-6 sm:px-8">
        <Question exercise={exercise} answer={answer} />
        {exercise.type === "listening" || exercise.type === "speaking" ? (
          <div className="mt-5">
            <Hear key={exercise.id} load={() => lessonsApi.questionSound(lesson.id, exercise.id)}>
              Listen
            </Hear>
          </div>
        ) : null}
        {exercise.type === "speaking" ? (
          <SpeakQuestion
            key={`speak-${exercise.id}`}
            busy={submitMutation.isPending}
            onSaid={(sound) => submitMutation.mutate(sound)}
            onSkip={() => submitMutation.mutate("")}
          />
        ) : exercise.type === "multiple_choice" && exercise.choices ? (
          <div className="mt-6 grid gap-3">
            {exercise.choices.map((choice, i) => (
              <button
                key={choice}
                type="button"
                disabled={submitMutation.isPending}
                onClick={() => submit(choice)}
                className="flex items-center gap-4 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3.5 text-left text-[17px] text-ink-900 transition hover:border-brand-500 hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-brand-500 disabled:opacity-60 dark:border-ink-700 dark:bg-ink-800 dark:text-ink-100 dark:hover:border-brand-500"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700"
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="min-w-0">{choice}</span>
              </button>
            ))}
          </div>
        ) : (
          <form
            className={`mt-6 flex gap-3 ${long ? "flex-col items-start" : "flex-wrap"}`}
            onSubmit={(e) => {
              e.preventDefault();
              submit(answer);
            }}
          >
            {long ? (
              <TextArea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                aria-label="Your answer"
                placeholder="Write your answer here"
                rows={8}
              />
            ) : (
              <Input
                key={exercise.id}
                autoFocus
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className="min-w-[180px] flex-1 px-4 py-3 text-[17px]"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                aria-label="Your answer"
                placeholder="Type your answer"
              />
            )}
            <button type="submit" className={MAIN_BUTTON} disabled={!answer.trim() || submitMutation.isPending}>
              {submitMutation.isPending ? "Checking…" : "Check"}
            </button>
          </form>
        )}
        {submitMutation.isError ? (
          <p role="alert" className="mt-4 text-[15px] text-red-700 dark:text-red-400">
            {problemOf(submitMutation.error)}
          </p>
        ) : null}
        {exercise.hint ? (
          <div className="mt-5 text-[16px]">
            {hintShown ? (
              <p className="text-slate-700 dark:text-ink-100">Hint: {exercise.hint}</p>
            ) : (
              <button
                type="button"
                className="font-bold text-brand-600 underline underline-offset-4 dark:text-brand-100"
                onClick={() => setHintShown(true)}
              >
                Show a hint
              </button>
            )}
          </div>
        ) : null}
      </Card>
    );
  } else {
    content = (
      <>
        <section className="rounded-[24px] bg-sky px-6 py-8 text-center text-sky-ink">
          <div className="flex justify-center gap-2" role="img" aria-label={`${stars} of 3 stars`}>
            {[1, 2, 3].map((n) => (
              <StarIcon key={n} className={`h-12 w-12 ${n <= stars ? "text-live-500" : "text-sky-ink/20"}`} />
            ))}
          </div>
          <h2 className="mt-3 font-display text-[29px] font-extrabold">
            {stars === 3 ? "Excellent!" : stars === 2 ? "Well done!" : "You finished it!"}
          </h2>
          <p className="mt-1 text-[17px]">
            You got {progress.score} of {progress.max_score} points.
          </p>
        </section>

        {toRepeat.length ? (
          <Card padding="none" className="px-6 py-5">
            <h2 className="font-display text-[20px] font-extrabold">Look at these again</h2>
            <ul className="mt-2 divide-y divide-slate-200 dark:divide-ink-700">
              {toRepeat.map(({ exercise: missed, result }) => (
                <li key={missed.id} className="py-3 text-[16px] leading-snug">
                  <b>{missed.question}</b>
                  <span className="mt-1 block text-slate-700 dark:text-ink-400">{result.explanation}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {lesson.speaking_closed ? (
          <ClosedFeature text={lesson.speaking_closed} about="This lesson also has sentences to say aloud, and Lumi checks how clear you are." />
        ) : null}

        {guiding ? null /* the day goes on with the next step */ : nextLesson ? (
          <section className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[24px] bg-brand-600 px-6 py-5 text-white">
            <div className="min-w-[220px] flex-1">
              <p className="text-[15px] text-brand-100">Next lesson</p>
              <h2 className="font-display text-[22px] font-extrabold leading-tight">{nextLesson.title}</h2>
              <p className="mt-1 text-[15px] leading-snug">{nextLesson.description}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/lessons/${nextLesson.id}`)}
              className="rounded-full bg-[#ffd257] px-7 py-3 text-[16px] font-bold text-[#17303a] transition hover:brightness-105 focus-visible:outline-3 focus-visible:outline-white"
            >
              Start next lesson →
            </button>
          </section>
        ) : (
          <Link to="/lessons" className={`${MAIN_BUTTON} self-start`}>
            Back to all lessons
          </Link>
        )}
      </>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5 pb-6">
      <header>
        <Link
          to="/lessons"
          className="inline-flex items-center gap-2 text-[15px] font-bold text-brand-600 hover:underline dark:text-brand-100"
        >
          <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" /> All lessons
        </Link>
        <h1 className="mt-2 font-display text-[29px] font-extrabold leading-tight text-ink-900 dark:text-ink-100">
          {lesson.title}
        </h1>

        {total > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <ol className="flex min-w-[160px] flex-1 gap-2">
              {lesson.exercises.map((ex, i) => {
                const step = answered.get(ex.id);
                const past = step !== undefined || (i < progress.exercises_attempted && ex.id !== exercise?.id);
                const colour = step?.result.is_correct === false ? "bg-amber-500" : past ? "bg-brand-500" : "bg-slate-300 dark:bg-ink-700";
                const current = !learning && ex.id === currentId;
                return (
                  <li key={ex.id} className="flex-1">
                    <button
                      type="button"
                      disabled={!step}
                      onClick={() => {
                        setLearning(false);
                        setLookingAt(ex.id);
                      }}
                      aria-label={`Question ${i + 1}${step ? (step.result.is_correct === null ? ", skipped" : step.result.is_correct ? ", right" : ", not right") : ""}`}
                      aria-current={current ? "step" : undefined}
                      className="block w-full py-2 focus-visible:outline-3 focus-visible:outline-brand-500"
                    >
                      <span className={`block rounded-full ${colour} ${current ? "h-3.5" : "h-2"}`} />
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="text-[15px] text-slate-700 dark:text-ink-400">
              {learning ? "First, learn" : position > 0 ? `Question ${position} of ${total}` : "Finished"}
            </p>
          </div>
        ) : null}
      </header>

      {content}

      {!learning && hasTeaching(lesson) ? (
        <button
          type="button"
          onClick={() => setLearning(true)}
          className="self-start text-[15px] font-bold text-brand-600 underline underline-offset-4 dark:text-brand-100"
        >
          Read the lesson again
        </button>
      ) : null}

      {lessonId ? <LessonMentorChat key={lessonId} lessonId={lessonId} /> : null}
    </div>
  );
}
