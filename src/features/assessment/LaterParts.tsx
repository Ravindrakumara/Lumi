import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { levelTestApi, type ChoicePartName, type PartState } from "../../api/levelTestApi";
import Button from "../../components/atoms/Button";
import Card from "../../components/atoms/Card";
import { useMyVoice } from "../../hooks/useMyProfile";
import { usedUp } from "../../utils/plans";

/** The first play and one replay, so it tests listening without feeling like a trap. */
const MAX_PLAYS = 2;

const MUTED = "text-sm text-slate-500 dark:text-ink-400";
const STRONG = "font-semibold text-ink-900 dark:text-ink-100";

function Heading({ title, note }: { title: string; note: string }) {
  return (
    <div className="text-center">
      <p className="font-bold text-ink-900 dark:text-ink-100">{title}</p>
      <p className={MUTED}>{note}</p>
    </div>
  );
}

interface PartProps {
  /** The level is on the screen: time for the walker to be happy. */
  onResult: (level: string) => void;
  onDone: (level: string) => void;
}

function Result({ test, detail, onResult, onDone }: PartProps & { test: PartState; detail: string }) {
  const shownLevel = test.result?.level;
  useEffect(() => {
    if (shownLevel) onResult(shownLevel);
    // Once for each result, not each time the page draws again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownLevel]);
  if (!test.result) return null;
  const { level } = test.result;
  return (
    <>
      <p className="font-display text-4xl font-extrabold text-brand-500">{level}</p>
      <p className={`mb-2 ${MUTED}`}>{detail} This is a practice level, not an IELTS score.</p>
      {test.result.overall ? <p className={STRONG}>Your overall level now: {test.result.overall}</p> : null}
      <Button className="mt-3" onClick={() => onDone(level)}>
        Walk on →
      </Button>
    </>
  );
}

/** Shared busy/error handling, and refreshing the profile when a part ends. */
function useTask() {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<PartState | void>, failure: string) {
    setBusy(true);
    setError("");
    try {
      const next = await task();
      // The overall level may have changed with a finished part.
      if (next && next.result) queryClient.invalidateQueries({ queryKey: ["profile"] });
    } catch (error) {
      setError(usedUp(error) ?? failure);
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, run };
}

/** A part answered by picking one of three options: listening or reading. */
function ChoicePart({
  part,
  title,
  note,
  onResult,
  onDone,
}: PartProps & {
  part: ChoicePartName;
  title: string;
  note: string;
}) {
  const voiceName = useMyVoice();
  const [test, setTest] = useState<PartState | null>(null);
  const [plays, setPlays] = useState(0);
  const { busy, error, run } = useTask();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const needsPlay = part === "listening" && plays === 0;

  useEffect(() => () => audioRef.current?.pause(), []);

  // Unlocked parts open by themselves. The ref stops a second start when
  // React runs the effect twice in development.
  const startedRef = useRef(false);
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = () =>
    run(async () => {
      setTest(await levelTestApi.start(part));
      setPlays(0);
    }, "Could not start this part. Please try again.");

  const play = () =>
    run(async () => {
      if (!test) return;
      const url = URL.createObjectURL(await levelTestApi.audio(test.attempt_id, voiceName));
      audioRef.current?.pause();
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      audioRef.current = audio;
      await audio.play();
      setPlays((count) => count + 1);
    }, "Could not play the sound. Check your internet connection.");

  const choose = (choice: number) =>
    run(async () => {
      if (!test?.question) return;
      audioRef.current?.pause();
      const next = await levelTestApi.answer(test.attempt_id, test.question.item, choice);
      setTest(next);
      setPlays(0);
      return next;
    }, "Could not save your answer. Please try again.");

  return (
    <div className="w-full space-y-3">
      <Heading title={title} note={note} />
      {!test ? (
        <div className="flex justify-center">
          {/* Only needed if opening it by itself failed. */}
          <Button onClick={start} loading={busy}>
            {busy ? "Opening" : "Try again"}
          </Button>
        </div>
      ) : test.result ? (
        <Card>
          <Result test={test} detail={`${test.result.correct} of ${test.total} correct.`} onResult={onResult} onDone={onDone} />
        </Card>
      ) : test.question ? (
        <Card>
          <p className="mb-3 text-xs font-bold uppercase text-slate-400 dark:text-ink-400">
            Question {test.number} of {test.total}
          </p>
          {part === "listening" ? (
            <Button onClick={play} disabled={busy || plays >= MAX_PLAYS}>
              {plays === 0 ? "Play" : plays < MAX_PLAYS ? "Play again" : "No replays left"}
            </Button>
          ) : (
            <p className="rounded-xl bg-[#fdf3d8] p-3 text-ink-900 dark:bg-ink-800 dark:text-ink-100">
              {test.question.passage}
            </p>
          )}
          <p className={`my-4 ${STRONG}`}>{test.question.text}</p>
          <div className="flex flex-col gap-2">
            {test.question.options.map((option, index) => (
              <Button key={option} variant="secondary" disabled={busy || needsPlay} onClick={() => choose(index)}>
                {option}
              </Button>
            ))}
          </div>
        </Card>
      ) : null}
      {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}

export function TypingPart({ onResult, onDone }: PartProps) {
  const { data } = useQuery({ queryKey: ["typing-task"], queryFn: levelTestApi.typingTask });
  const [text, setText] = useState("");
  const [test, setTest] = useState<PartState | null>(null);
  const { busy, error, run } = useTask();
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const submit = () =>
    run(async () => {
      const next = await levelTestApi.submitTyping(text);
      setTest(next);
      return next;
    }, "Could not check your writing. Please try again.");

  return (
    <div className="w-full space-y-3">
      <Heading title="Typing" note="Write two or three sentences of your own." />
      {test?.result ? (
        <Card>
          <Result test={test} detail={test.result.feedback} onResult={onResult} onDone={onDone} />
        </Card>
      ) : data ? (
        <Card>
          <p className={`mb-2 ${STRONG}`}>{data.task}</p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            maxLength={1500}
            aria-label={data.task}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-ink-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className={MUTED}>
              {words} words (at least {data.min_words})
            </span>
            <Button onClick={submit} loading={busy} disabled={words < data.min_words}>
              Check my writing
            </Button>
          </div>
        </Card>
      ) : null}
      {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}

/** Reading. The interview already covers speaking and listening. */
export function ReadingPart(props: PartProps) {
  return <ChoicePart part="reading" title="Reading" note="Six short texts, one question each." {...props} />;
}
