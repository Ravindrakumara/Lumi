import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, type CSSProperties } from "react";
import { Link, Navigate, useOutletContext } from "react-router-dom";
import { progressApi } from "../../api/progressApi";
import { subscriptionApi } from "../../api/subscriptionApi";
import { useToday } from "../../hooks/useToday";
import { isToday, Week, type LearnerOutlet } from "./HomePage";

const PLANS_AFTER_DAYS = 3;

const some = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** The plans, shown once and only after a few days with Lumi. */
function PlansOnce({ days }: { days: number }) {
  const queryClient = useQueryClient();
  const { data: subscription } = useQuery({ queryKey: ["subscription"], queryFn: subscriptionApi.getMine });
  const stayFree = useMutation({
    mutationFn: () => subscriptionApi.selectPlan({ tier_id: "free" }),
    onSuccess: (saved) => queryClient.setQueryData(["subscription"], saved),
  });
  if (!subscription || subscription.plan_selected || !["free", "trial"].includes(subscription.tier.id)) return null;
  return (
    <section className="hm-panel">
      <h2>You practised on {days} days this week!</h2>
      <p className="hm-soft mb-4 mt-1">{subscription.trial_days_left ? "After your trial the free plan goes on." : "Your free plan goes on."} A bigger plan gives you more time with Lumi every day.</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link to="/choose-plan" className="hm-go">
          See the plans
        </Link>
        <button type="button" className="hm-line" disabled={stayFree.isPending} onClick={() => stayFree.mutate()}>
          Not now
        </button>
      </div>
    </section>
  );
}

/** The clear end of a day: what the learner did, and what comes tomorrow. */
export default function FinishedPage() {
  const { openTalk } = useOutletContext<LearnerOutlet>();
  const { practice, steps, lesson, ended, finished, go } = useToday(openTalk);
  const { data: progress } = useQuery({ queryKey: ["progress"], queryFn: () => progressApi.summary() });
  const stars = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 130) % 1500}ms` })) as CSSProperties[],
    []
  );
  if (!practice) return null;
  if (!ended) return <Navigate to="/" replace />;

  const learned = (progress?.lessons ?? []).filter((l) => l.is_completed && isToday(l.completed_at));
  const minutes = Math.round(practice.talk_seconds / 60);
  const skills = Math.round((practice.steps.find((s) => s.key === "skills")?.share ?? 0) * 3);
  const did = [
    practice.reviews ? `You repeated ${some(practice.reviews, "old word or mistake", "old words and mistakes")}.` : "",
    practice.sounds ? `You practised ${some(practice.sounds, "sound", "sounds")} aloud.` : "",
    ...learned.map((l) => `You finished the lesson “${l.title}”.`),
    !learned.length && practice.answers ? `You answered ${some(practice.answers, "question", "questions")}.` : "",
    skills === 3 ? "You listened, read and wrote." : skills ? `You did ${skills} of 3 tasks: listen, read, write.` : "",
    minutes
      ? `You talked with Lumi for ${some(minutes, "minute", "minutes")}.`
      : practice.messages
        ? `You wrote ${some(practice.messages, "message", "messages")} to Lumi.`
        : "",
  ].filter(Boolean);
  const days = practice.week.filter((d) => d.done).length;
  const skipped = steps.filter((s) => s.skipped);

  return (
    <>
      <section className="hm-panel hm-finished">
        {finished ? stars.map((style, i) => <i key={i} className="hm-star-fall" style={style} aria-hidden="true" />) : null}
        <h2>{finished ? "You are finished for today!" : "That is all for today"}</h2>
        {did.length ? (
          <ul>
            {did.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        ) : (
          <p className="hm-soft mt-2">No practice yet. One small step is enough to start.</p>
        )}
        {skipped.length ? (
          <p className="mt-3">
            You skipped{" "}
            {skipped.map((s, i) => (
              <span key={s.key}>
                {!i ? "" : i === skipped.length - 1 ? " and " : ", "}
                <button type="button" className="hm-line" onClick={() => go(s.key)}>
                  {s.name}
                </button>
              </span>
            ))}
            . You can still do it.
          </p>
        ) : null}
        <Week practice={practice} />
      </section>
      <section className="hm-panel">
        <h2>Tomorrow</h2>
        <p className="hm-soft mb-4 mt-1">
          {lesson ? `Your next lesson is “${lesson.title}”.` : "You can take the level test, or repeat a lesson you like."}
        </p>
        <Link to="/" className="hm-go">
          See you tomorrow
        </Link>
      </section>
      {days >= PLANS_AFTER_DAYS ? <PlansOnce days={days} /> : null}
    </>
  );
}
