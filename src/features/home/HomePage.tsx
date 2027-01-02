import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext } from "react-router-dom";
import { dailyApi } from "../../api/dailyApi";
import { lessonsApi } from "../../api/lessonsApi";
import type { Practice } from "../../api/practiceApi";
import { subscriptionApi } from "../../api/subscriptionApi";
import { useMyProfile, useSaveProfile } from "../../hooks/useMyProfile";
import { useToday } from "../../hooks/useToday";
import type { Lanterns } from "./RoadScene";

/** What every learner page can ask the layout to do. */
export interface LearnerOutlet {
  openTalk: () => void;
  /** The pronunciation page shows its lanterns on the 3D road. */
  setLanterns: (lanterns: Lanterns | null) => void;
  /** Lumi is leading the learner through today's steps. */
  guiding: boolean;
}

export function isToday(iso: string | null | undefined) {
  return Boolean(iso) && new Date(iso!).toDateString() === new Date().toDateString();
}

function streakText({ streak, longest_streak, practised_today }: Practice) {
  if (!streak) return "Practise today to start your days in a row.";
  const days = `${streak} ${streak === 1 ? "day" : "days"} in a row`;
  if (!practised_today) return `${days}. Practise today to keep it.`;
  return longest_streak > streak ? `${days}. Your best is ${longest_streak}.` : `${days}. Well done!`;
}

export function Week({ practice }: { practice: Practice }) {
  return (
    <div className="hm-week">
      <p>{streakText(practice)}</p>
      <ol>
        {practice.week.map(({ day, done }, i) => {
          // Noon, so no time zone can move it to another day.
          const date = new Date(`${day}T12:00`);
          const today = i === practice.week.length - 1;
          return (
            <li key={day} className={`${done ? "done" : ""} ${today ? "today" : ""}`}>
              <i aria-hidden="true">{done ? "✓" : ""}</i>
              <span aria-hidden="true">{today ? "Today" : date.toLocaleDateString("en", { weekday: "short" })}</span>
              <span className="sr-only">
                {date.toLocaleDateString("en", { weekday: "long" })}: {done ? "practised" : "no practice"}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function HomePage() {
  const { openTalk } = useOutletContext<LearnerOutlet>();
  const { data: profile } = useMyProfile();
  const save = useSaveProfile();
  const { practice, lesson, steps, done, ended, finished, minutes, go, goOn } = useToday(openTalk);
  const { data: lessons, isError } = useQuery({ queryKey: ["lessons", "all"], queryFn: () => lessonsApi.list() });
  const { data: weekly } = useQuery({ queryKey: ["weekly"], queryFn: dailyApi.weekly, staleTime: Infinity });
  const { data: subscription } = useQuery({ queryKey: ["subscription"], queryFn: subscriptionApi.getMine });
  const trialLeft = subscription?.trial_days_left ?? 0;
  const levelIsDone = Boolean(lessons) && !lesson;

  return (
    <>
      {!profile || profile.walker ? null : (
        <section className="hm-panel">
          <h2>Who will walk with you?</h2>
          <p className="hm-soft mb-4 mt-1">You can change this later in Settings.</p>
          <div className="flex gap-3">
            <button type="button" className="hm-go" disabled={save.isPending} onClick={() => save.mutate({ walker: "girl" })}>
              Girl
            </button>
            <button type="button" className="hm-go" disabled={save.isPending} onClick={() => save.mutate({ walker: "boy" })}>
              Boy
            </button>
          </div>
        </section>
      )}

      <section className="hm-panel hm-day">
        {steps.length ? (
          <>
            <h2>{finished ? "You are finished for today" : ended ? "That is all for today" : `Today: about ${minutes} minutes`}</h2>
            <ol className="hm-steps">
              {steps.map((step, i) => (
                <li key={step.key}>
                  <button type="button" onClick={() => go(step.key)}>
                    <i className={step.done ? "done" : ""} aria-hidden="true">
                      {step.done ? "✓" : i + 1}
                    </i>
                    <span>
                      <b>{step.name}</b>
                      {step.about}
                    </span>
                    <em>{step.done ? "Done" : step.skipped ? "Skipped" : step.share ? step.sofar : ""}</em>
                  </button>
                </li>
              ))}
            </ol>
            {ended ? (
              <Link to="/finished" className="hm-go w-full">
                See my day
              </Link>
            ) : (
              <button type="button" className="hm-go hm-start" onClick={() => goOn()}>
                {done || steps.some((s) => s.share) ? "Continue today" : "Start today"}
              </button>
            )}
          </>
        ) : (
          <p className="hm-soft">{isError ? "Your day could not be loaded. Please try again." : "Getting your day ready…"}</p>
        )}
      </section>

      {weekly?.open ? (
        <section className="hm-panel">
          <h2>Your weekly check is ready</h2>
          <p className="hm-soft mb-4 mt-1">Ten easy minutes. You see what you remember, and you cannot fail.</p>
          <Link to="/weekly" className="hm-go">
            Start the check
          </Link>
        </section>
      ) : null}

      {levelIsDone ? (
        <section className="hm-panel">
          <h2>All open lessons are done</h2>
          <p className="hm-soft mb-4 mt-1">Well done! Take the level test to see if you are ready to move up.</p>
          <Link to="/assessment" className="hm-go">
            Take the level test
          </Link>
        </section>
      ) : null}

      {trialLeft ? (
        <section className="hm-panel">
          <h2>
            {trialLeft === 1 ? "The last day of your trial" : `${trialLeft} days left in your trial`}
          </h2>
          <p className="hm-soft mb-4 mt-1">Everything in Lumi is open for you. After it you go on with the free plan, and you keep all you did.</p>
          <Link to="/choose-plan" className="hm-line">
            See the plans
          </Link>
        </section>
      ) : null}

      <section className="hm-panel">
        <h2>Role play</h2>
        <p className="hm-soft mb-4 mt-1">Practise a real situation. Lumi plays the other person.</p>
        <Link to="/role-play" className="hm-go">
          Choose a situation
        </Link>
      </section>

      {practice ? (
        <section className="hm-panel">
          <Week practice={practice} />
          <Link to="/settings" className="hm-line mt-2">
            Change my goal
          </Link>
        </section>
      ) : null}
    </>
  );
}
