import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { dailyApi, type Choices, type Daily } from "../../api/dailyApi";
import Spinner from "../../components/atoms/Spinner";
import type { LearnerOutlet } from "../home/HomePage";
import { Ask, Hear, problemOf } from "./parts";

const PARTS = [
  { key: "listen", name: "Listen" },
  { key: "read", name: "Read" },
  { key: "write", name: "Write" },
] as const;
type Part = (typeof PARTS)[number]["key"];

/** Three small tasks about one theme: listen, read and write. */
export default function DailyPage() {
  // Today's tasks stay the same while the learner works on them.
  const { data, isError, refetch } = useQuery({ queryKey: ["daily"], queryFn: dailyApi.get, staleTime: 60_000, refetchOnWindowFocus: false });
  if (!data) {
    return (
      <div className="dy">
        {isError ? (
          <>
            <h1>Today's tasks did not open</h1>
            <button type="button" className="hm-go w-fit" onClick={() => refetch()}>
              Try again
            </button>
          </>
        ) : (
          <Spinner size={28} />
        )}
      </div>
    );
  }
  return <Tasks key={data.theme} daily={data} />;
}

function Tasks({ daily }: { daily: Daily }) {
  const { guiding } = useOutletContext<LearnerOutlet>();
  const queryClient = useQueryClient();
  const [done, setDone] = useState<Record<Part, boolean>>({ listen: daily.listen.done, read: daily.read.done, write: daily.write.done });
  const [at, setAt] = useState<Part>(PARTS.find(({ key }) => !done[key])?.key ?? "listen");
  const after = PARTS.find(({ key }) => !done[key] && key !== at);

  function finish(part: Part) {
    setDone((was) => ({ ...was, [part]: true }));
    queryClient.setQueryData<Daily>(["daily"], (now) => now && { ...now, [part]: { ...now[part], done: true } });
    queryClient.invalidateQueries({ queryKey: ["practice"] });
  }
  const next = done[at] ? (
    after ? (
      <button type="button" className="hm-go w-fit" onClick={() => setAt(after.key)}>
        Next: {after.name.toLowerCase()}
      </button>
    ) : guiding ? null : (
      <Link to="/" className="hm-go w-fit">
        All three are done. Go home
      </Link>
    )
  ) : null;

  return (
    <div className="dy">
      <h1>{daily.theme}</h1>
      <ol className="dy-path">
        {PARTS.map(({ key, name }) => (
          <li key={key}>
            <button type="button" className={done[key] ? "done" : ""} aria-current={at === key ? "step" : undefined} onClick={() => setAt(key)}>
              {done[key] ? "✓ " : ""}
              {name}
            </button>
          </li>
        ))}
      </ol>
      {at === "listen" ? <Listening daily={daily} onDone={() => finish("listen")} /> : null}
      {at === "read" ? <Reading daily={daily} onDone={() => finish("read")} /> : null}
      {at === "write" ? <Writing daily={daily} onDone={() => finish("write")} /> : null}
      {next}
    </div>
  );
}

function Questions({ part, questions, onDone, onText }: { part: "listen" | "read"; questions: Choices[]; onDone: () => void; onText?: (text: string | null) => void }) {
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));
  const check = useMutation({
    mutationFn: () => dailyApi.answer(part, answers),
    onSuccess: ({ text }) => {
      onText?.(text);
      onDone();
    },
  });
  return (
    <>
      {questions.map((q, i) => (
        <Ask
          key={q.question}
          {...q}
          value={answers[i]}
          onChange={(value) => setAnswers(answers.map((a, k) => (k === i ? value : a)))}
          marked={check.data?.results[i]}
        />
      ))}
      {check.isError ? (
        <p role="alert" className="dy-problem">
          {problemOf(check.error)}
        </p>
      ) : null}
      {check.data ? null : (
        <button type="button" className="hm-go w-fit" disabled={answers.some((a) => !a) || check.isPending} onClick={() => check.mutate()}>
          Check
        </button>
      )}
    </>
  );
}

function Listening({ daily, onDone }: { daily: Daily; onDone: () => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <>
      <Hear load={dailyApi.sound}>Listen</Hear>
      <p className="hm-soft">You can listen as many times as you like.</p>
      <Questions part="listen" questions={daily.listen.questions} onDone={onDone} onText={setText} />
      {text ? <p className="dy-text">{text}</p> : null}
    </>
  );
}

function Reading({ daily, onDone }: { daily: Daily; onDone: () => void }) {
  return (
    <>
      <p className="dy-text">{daily.read.text}</p>
      <Questions part="read" questions={daily.read.questions} onDone={onDone} />
    </>
  );
}

function Writing({ daily, onDone }: { daily: Daily; onDone: () => void }) {
  const [text, setText] = useState("");
  const send = useMutation({ mutationFn: () => dailyApi.write(text), onSuccess: onDone });
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const tips = send.data?.tips;
  return (
    <>
      <label className="grid gap-3">
        <span className="dy-question">{daily.write.task}</span>
        <textarea className="dy-input" value={text} maxLength={3000} onChange={(e) => setText(e.target.value)} readOnly={send.isPending} />
      </label>
      {send.isError ? (
        <p role="alert" className="dy-problem">
          {problemOf(send.error)}
        </p>
      ) : null}
      {tips ? (
        <div className={`dy-marked ${tips.length ? "wrong" : "right"}`} role="status">
          <b>{tips.length ? "Good work! Look at this:" : "Good work! Lumi found no mistake."}</b>
          {tips.map((tip) => (
            <p key={tip.better} className="mt-2">
              {tip.said ? (
                <>
                  You wrote: {tip.said}
                  <br />
                </>
              ) : null}
              Better: <strong>{tip.better}</strong>
            </p>
          ))}
          {tips.length ? <p className="mt-2">You will practise {tips.length === 1 ? "this sentence" : "these sentences"} again tomorrow.</p> : null}
        </div>
      ) : null}
      <div className="dy-row">
        <button type="button" className="hm-go" disabled={words < daily.write.least || send.isPending} onClick={() => send.mutate()}>
          {send.isPending ? "Lumi is reading…" : tips ? "Check again" : "Show Lumi"}
        </button>
        <span className="dy-count">
          {words} {words === 1 ? "word" : "words"}
          {words < daily.write.least ? `. Write ${daily.write.least} or more.` : ""}
        </span>
      </div>
    </>
  );
}
