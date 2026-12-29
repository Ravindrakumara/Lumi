import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { dailyApi } from "../../api/dailyApi";
import Spinner from "../../components/atoms/Spinner";
import type { LearnerOutlet } from "../home/HomePage";
import { Ask, problemOf } from "./parts";

/** Old words and mistakes, one at a time. A right answer rests longer before
 * it comes back; a miss comes back tomorrow. */
export default function ReviewPage() {
  const { guiding } = useOutletContext<LearnerOutlet>();
  const queryClient = useQueryClient();
  // Fixed when the page opens: an answered one must not leave the list while the learner reads why.
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ["review"],
    queryFn: dailyApi.review,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState("");
  const [hint, setHint] = useState(false);
  const [right, setRight] = useState(0);
  const item = data?.items[at];
  const check = useMutation({
    mutationFn: () => dailyApi.answerReview(item!.id, answer),
    onSuccess: (result) => {
      if (result.right) setRight((n) => n + 1);
      queryClient.invalidateQueries({ queryKey: ["practice"] });
      queryClient.invalidateQueries({ queryKey: ["steps"] });
    },
  });

  function next() {
    check.reset();
    setAnswer("");
    setHint(false);
    setAt(at + 1);
  }
  async function more() {
    await refetch();
    setAt(0);
    setRight(0);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (check.data) next();
    else if (answer.trim()) check.mutate();
  }

  if (!data) {
    return (
      <div className="dy">
        {isError ? (
          <>
            <h1>Your old words did not open</h1>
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

  if (!item) {
    const all = data.items.length;
    return (
      <div className="dy">
        <h1>{all ? (right === all ? "You remembered everything!" : `You remembered ${right} of ${all}`) : "Nothing to repeat now"}</h1>
        <p>
          {!all
            ? "New words and mistakes come back here after a day or two."
            : right === all
              ? "These words rest now, and come back later."
              : "The others come back tomorrow. That is how they stay in your memory."}
        </p>
        <div className="dy-row">
          {all && data.more ? (
            <button type="button" className={guiding ? "hm-line" : "hm-go"} onClick={more} disabled={isFetching}>
              Practise more
            </button>
          ) : null}
          {guiding ? null : (
            <Link to="/" className={all && data.more ? "hm-line" : "hm-go"}>
              Go home
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <form className="dy" onSubmit={submit}>
      <h1>Do you remember?</h1>
      <div className="dy-marks" role="img" aria-label={`Number ${at + 1} of ${data.items.length}`}>
        {data.items.map(({ id }, i) => (
          <i key={id} className={i < at ? "done" : i === at ? "now" : ""} />
        ))}
      </div>
      {item.said ? <p className="dy-text">You said: “{item.said}”</p> : null}
      <Ask key={item.id} question={item.question} choices={item.choices} value={answer} onChange={setAnswer} marked={check.data} />
      {check.isError ? (
        <p role="alert" className="dy-problem">
          {problemOf(check.error)}
        </p>
      ) : null}
      {hint && item.hint && !check.data ? <p className="hm-soft">{item.hint}</p> : null}
      <div className="dy-row">
        <button type="submit" className="hm-go" disabled={!answer.trim() || check.isPending}>
          {check.data ? "Next" : "Check"}
        </button>
        {item.hint && !hint && !check.data ? (
          <button type="button" className="hm-line" onClick={() => setHint(true)}>
            Help me
          </button>
        ) : null}
      </div>
    </form>
  );
}
