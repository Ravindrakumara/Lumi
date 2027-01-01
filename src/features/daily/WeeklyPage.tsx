import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { dailyApi, type WeeklyResult } from "../../api/dailyApi";
import Spinner from "../../components/atoms/Spinner";
import { Ask, Hear, problemOf } from "./parts";

function words({ right, total, before }: WeeklyResult): string {
  const share = right / total;
  if (before && share > before.right / before.total) return `Last week you had ${before.right} of ${before.total}. You are getting better!`;
  if (share === 1) return "Everything was right. Wonderful!";
  if (share >= 0.7) return "Most of this week stayed in your memory. Well done!";
  return "This week had hard things. They come back in your daily practice, so they get easier.";
}

/** Ten easy minutes, once a week: what does the learner remember? */
export default function WeeklyPage() {
  const queryClient = useQueryClient();
  const { data, isError, refetch } = useQuery({ queryKey: ["weekly"], queryFn: dailyApi.weekly, staleTime: Infinity, refetchOnWindowFocus: false });
  const [at, setAt] = useState(-1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const finish = useMutation({
    mutationFn: () => dailyApi.finishWeekly(answers),
    onSuccess: () => ["practice", "steps"].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] })),
  });
  // Home must not offer it again; this page keeps the questions for the result.
  const leave = () => queryClient.invalidateQueries({ queryKey: ["weekly"] });

  if (!data) {
    return (
      <div className="dy">
        {isError ? (
          <>
            <h1>The weekly check did not open</h1>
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

  if (finish.data) {
    const missed = data.questions.filter((q) => finish.data.results[q.id] && !finish.data.results[q.id].right);
    return (
      <div className="dy">
        <h1>Your week</h1>
        <p className="dy-score">
          {finish.data.right} <small>of {finish.data.total}</small>
        </p>
        <p>{words(finish.data)}</p>
        {missed.length ? <h2>Look at these again</h2> : null}
        {missed.map((q) => (
          <Ask key={q.id} {...q} value={answers[q.id] ?? ""} onChange={() => {}} marked={finish.data.results[q.id]} />
        ))}
        <Link to="/" className="hm-go w-fit" onClick={leave}>
          Go home
        </Link>
      </div>
    );
  }

  if (!data.open) {
    return (
      <div className="dy">
        <h1>{data.last ? "This week's check is done" : "Your first weekly check comes soon"}</h1>
        <p>
          {data.last
            ? `You had ${data.last.right} of ${data.last.total} right. The next check comes after seven days.`
            : "Practise for a week. Then ten easy minutes show you what you remember."}
        </p>
        <Link to="/" className="hm-go w-fit">
          Go home
        </Link>
      </div>
    );
  }

  const question = data.questions[at];
  if (!question) {
    return (
      <div className="dy">
        <h1>Your weekly check</h1>
        <p>
          {data.questions.length} easy questions, about ten minutes. There is no clock, and you cannot fail. You only see what you
          remember.
        </p>
        <button type="button" className="hm-go w-fit" onClick={() => setAt(0)}>
          Start
        </button>
      </div>
    );
  }

  const last = at === data.questions.length - 1;
  const answer = answers[question.id] ?? "";
  return (
    <form
      className="dy"
      onSubmit={(e) => {
        e.preventDefault();
        if (!last) setAt(at + 1);
        else finish.mutate();
      }}
    >
      <h1>
        Question {at + 1} of {data.questions.length}
      </h1>
      <div className="dy-marks" aria-hidden="true">
        {data.questions.map(({ id }, i) => (
          <i key={id} className={i < at ? "done" : i === at ? "now" : ""} />
        ))}
      </div>
      {question.listen ? (
        <Hear key={`${question.id} sound`} load={() => dailyApi.weeklySound(question.id)}>
          Listen
        </Hear>
      ) : null}
      {question.text ? <p className="dy-text">{question.text}</p> : null}
      <Ask key={question.id} {...question} value={answer} onChange={(value) => setAnswers({ ...answers, [question.id]: value })} />
      {finish.isError ? (
        <p role="alert" className="dy-problem">
          {problemOf(finish.error)}
        </p>
      ) : null}
      <div className="dy-row">
        <button type="submit" className="hm-go" disabled={!answer.trim() || finish.isPending}>
          {last ? "See my week" : "Next"}
        </button>
        {at ? (
          <button type="button" className="hm-line" onClick={() => setAt(at - 1)}>
            Back
          </button>
        ) : null}
      </div>
    </form>
  );
}
