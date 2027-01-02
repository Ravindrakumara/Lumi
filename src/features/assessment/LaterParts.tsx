import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { levelTestApi, type ChoicePartName, type PartClock, type PartState, type TimedPart } from "../../api/levelTestApi";
import Button from "../../components/atoms/Button";
import Card from "../../components/atoms/Card";
import { useMyVoice } from "../../hooks/useMyProfile";
import { usedUp } from "../../utils/plans";
import Clock, { useTimeLeft } from "./Clock";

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

/** Says how much time there is, and starts the clock only when the learner is
 * ready. A part that is already open goes on by itself. */
function Ready({ part, about, onStart, busy }: { part: TimedPart; about?: string; onStart: (moreTime: boolean) => void; busy: boolean }) {
  const [clock, setClock] = useState<PartClock | null>(null);
  const [failed, setFailed] = useState(false);
  const [more, setMore] = useState(false);
  const goOn = useRef(onStart);
  goOn.current = onStart;
  const asked = useRef(false);

  async function load() {
    setFailed(false);
    try {
      const got = await levelTestApi.clock(part);
      if (got.open && !got.again) goOn.current(false);
      setClock(got);
    } catch {
      setFailed(true);
    }
  }
  useEffect(() => {
    if (asked.current) return; // React runs effects twice in development
    asked.current = true;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failed) {
    return (
      <div className="lt-ready">
        <p>This part did not open. Check the internet.</p>
        <Button onClick={load}>Try again</Button>
      </div>
    );
  }
  if (!clock) return <p className="lt-ready">Opening…</p>;
  return (
    <div className="lt-ready">
      <p className="lt-minutes">{more ? clock.more_minutes : clock.minutes} minutes</p>
      {clock.again ? (
        <p>
          <b>The time ended while you were away. You can try this part one more time.</b>
        </p>
      ) : null}
      {about ? <p>{about}</p> : null}
      <p>The clock starts when you press Start. It does not stop if you close the page. When the time ends, I keep your work and we go on.</p>
      {clock.more_minutes > clock.minutes ? (
        <label className="lt-more">
          <input id={`more-time-${part}`} type="checkbox" checked={more} onChange={(e) => setMore(e.target.checked)} />
          I need more time ({clock.more_minutes} minutes)
        </label>
      ) : null}
      <Button onClick={() => onStart(more)} loading={busy}>
        {clock.open && !clock.again ? "Go on" : "Start"}
      </Button>
    </div>
  );
}

/** Ends a part by itself when its time is over. */
function useEnd(test: PartState | null, busy: boolean, end: () => void) {
  const left = useTimeLeft(test);
  const over = left === 0 && !test?.result;
  const ended = useRef<PartState | null>(null);
  const latest = useRef(end);
  latest.current = end;
  useEffect(() => {
    if (!over || busy || ended.current === test) return;
    ended.current = test; // once; after a lost connection the learner presses the button
    latest.current();
  }, [over, busy, test]);
  return { left, over };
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
  const aloud = Boolean(test?.question?.read_aloud);

  useEffect(() => () => audioRef.current?.pause(), []);

  const start = (moreTime = false) =>
    run(async () => {
      const next = await levelTestApi.start(part, moreTime);
      setTest(next);
      setPlays(0);
      return next;
    }, "Could not start this part. Please try again.");

  const end = () =>
    run(async () => {
      if (!test) return;
      const next = await levelTestApi.finish(test.attempt_id);
      setTest(next);
      return next;
    }, "Your answers are saved, but the internet is away. Please try again.");

  const { left, over } = useEnd(test, busy, end);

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

  // A small child cannot read "Play": Lumi starts by herself, after their click.
  const heard = useRef("");
  const item = test?.question?.item;
  useEffect(() => {
    if (!aloud || !item || heard.current === item || busy) return;
    heard.current = item;
    void play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aloud, item, busy]);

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
        part === "reading" ? (
          <Ready part="reading" onStart={start} busy={busy} />
        ) : (
          <div className="flex justify-center">
            <Button onClick={() => start()} loading={busy}>
              Start
            </Button>
          </div>
        )
      ) : test.result ? (
        <Card>
          <Result test={test} detail={`${test.result.correct} of ${test.result.asked} right.${
              test.result.blank ? ` There was no time for ${test.result.blank === 1 ? "1 question" : `${test.result.blank} questions`}.` : ""
            }`} onResult={onResult} onDone={onDone} />
        </Card>
      ) : over ? (
        <Over busy={busy} onAgain={end} />
      ) : test.question ? (
        <Card>
          <Clock left={left} seconds={test.seconds} />
          <p className="mb-3 text-xs font-bold uppercase text-slate-400 dark:text-ink-400">
            Question {test.number}
          </p>
          {part === "listening" ? (
            <Button onClick={play} disabled={busy || plays >= MAX_PLAYS}>
              {plays === 0 ? "▶ Play" : plays < MAX_PLAYS ? "Play again" : "No replays left"}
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
                {aloud ? `${index + 1}. ${option}` : option}
              </Button>
            ))}
          </div>
        </Card>
      ) : null}
      {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}

/** The time is over: Lumi ends the part, or the learner asks again. */
function Over({ busy, onAgain }: { busy: boolean; onAgain: () => void }) {
  return (
    <div className="lt-ready" role="status">
      <p className="lt-minutes">Time is up</p>
      <p>Lumi has your work and is checking it.</p>
      {busy ? null : <Button onClick={onAgain}>Try again</Button>}
    </div>
  );
}

const SAVE_AFTER_MS = 1500;

export function TypingPart({ onResult, onDone }: PartProps) {
  const [text, setText] = useState("");
  const [test, setTest] = useState<PartState | null>(null);
  const { busy, error, run } = useTask();
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const writing = test?.writing;
  const saved = useRef("");

  const start = (moreTime: boolean) =>
    run(async () => {
      const next = await levelTestApi.start("typing", moreTime);
      saved.current = next.writing?.text ?? "";
      setText(saved.current);
      setTest(next);
      return next;
    }, "Could not start this part. Please try again.");

  const submit = () =>
    run(async () => {
      if (!test) return;
      const next = await levelTestApi.finish(test.attempt_id, text);
      setTest(next);
      return next;
    }, "Your writing is saved, but it could not be checked. Please try again.");

  const { left, over } = useEnd(test, busy, submit);

  // Lumi keeps the writing while the learner types, so a lost connection or a
  // closed page loses almost nothing.
  const attempt = writing ? test.attempt_id : null;
  useEffect(() => {
    if (!attempt || busy || over || text === saved.current) return;
    const timer = setTimeout(() => {
      levelTestApi.saveText(attempt, text).then(
        () => (saved.current = text),
        () => undefined // sent again with the next words, or at the end
      );
    }, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [attempt, text, busy, over]);

  return (
    <div className="w-full space-y-3">
      <Heading title="Writing" note="A short text in your own words." />
      {!test ? (
        <Ready
          part="typing"
          about="You type a text about one topic. I show you how long it should be, and what to write about."
          onStart={start}
          busy={busy}
        />
      ) : test.result ? (
        <Card>
          <Result test={test} detail={test.result.feedback} onResult={onResult} onDone={onDone} />
        </Card>
      ) : over ? (
        <Over busy={busy} onAgain={submit} />
      ) : writing ? (
        <Card>
          <Clock left={left} seconds={test.seconds} />
          <p className={`mb-2 ${STRONG}`}>{writing.task}</p>
          {writing.parts.length ? (
            <>
              <p className={MUTED}>Write about each of these:</p>
              <ul className="mb-3 ml-5 list-disc text-[15px] text-ink-900 dark:text-ink-100">
                {writing.parts.map((part) => (
                  <li key={part}>{part}</li>
                ))}
              </ul>
            </>
          ) : null}
          <textarea
            id="level-test-writing"
            value={text}
            onChange={(e) => setText(e.target.value)}
            readOnly={busy}
            rows={7}
            maxLength={3000}
            aria-label={writing.task}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-ink-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className={MUTED}>
              {words} words. Try to write about {writing.about_words}, and at least {writing.min_words}.
            </span>
            <Button onClick={submit} loading={busy} disabled={words < writing.min_words}>
              Check my writing
            </Button>
          </div>
        </Card>
      ) : null}
      {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
    </div>
  );
}

export function ListeningPart(props: PartProps) {
  return <ChoicePart part="listening" title="Listening" note="Listen, and choose the right answer. You can hear it two times." {...props} />;
}

export function ReadingPart(props: PartProps) {
  return <ChoicePart part="reading" title="Reading" note="Short texts, with one question each." {...props} />;
}
