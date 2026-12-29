import { useQuery } from "@tanstack/react-query";
import { Link, useOutletContext } from "react-router-dom";
import { lessonsApi } from "../../api/lessonsApi";
import { progressApi } from "../../api/progressApi";
import { type Practice, practiceApi } from "../../api/practiceApi";
import { useMyProfile, useSaveProfile } from "../../hooks/useMyProfile";
import type { Lanterns } from "./RoadScene";
import { nextLesson } from "../lessons/nextLesson";

/** What every learner page can ask the layout to do. */
export interface LearnerOutlet {
  openTalk: () => void;
  /** The pronunciation page shows its lanterns on the 3D road. */
  setLanterns: (lanterns: Lanterns | null) => void;
}

function isToday(iso: string | null | undefined) {
  return Boolean(iso) && new Date(iso!).toDateString() === new Date().toDateString();
}

function Goal({ name, text, done }: { name: string; text: string; done: number }) {
  return (
    <>
      <b>{name}</b>
      <span>{text}</span>
      <span className="hm-bar">
        <i style={{ width: `${Math.min(1, done) * 100}%` }} />
      </span>
    </>
  );
}

function streakText({ streak, longest_streak, practised_today }: Practice) {
  if (!streak) return "Practise today to start your days in a row.";
  const days = `${streak} ${streak === 1 ? "day" : "days"} in a row`;
  if (!practised_today) return `${days}. Practise today to keep it.`;
  return longest_streak > streak ? `${days}. Your best is ${longest_streak}.` : `${days}. Well done!`;
}

function Week({ practice }: { practice: Practice }) {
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
  const { data: progress } = useQuery({ queryKey: ["progress"], queryFn: () => progressApi.summary() });
  const { data: practice } = useQuery({ queryKey: ["practice"], queryFn: practiceApi.get });
  const { data: lessons, isError } = useQuery({ queryKey: ["lessons", "all"], queryFn: () => lessonsApi.list() });

  const next = nextLesson(lessons ?? [], profile?.cefr_level);
  const goal = practice?.goal_minutes ?? profile?.daily_talk_minutes ?? 5;
  const spoken = Math.floor((practice?.talk_seconds ?? 0) / 60);
  const lessonsToday = (progress?.lessons ?? []).filter((l) => l.is_completed && isToday(l.completed_at)).length;
  const finished = Number(spoken >= goal) + Number(lessonsToday > 0);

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

      <section className="hm-panel">
        {next ? (
          <>
            <h2>{next.title}</h2>
            <p className="hm-soft hm-about mb-4 mt-1">
              {next.description} About {next.duration_minutes} minutes.
            </p>
            <Link to={`/lessons/${next.id}`} className="hm-go">
              Start lesson
            </Link>
          </>
        ) : lessons ? (
          <>
            <h2>All open lessons are done</h2>
            <p className="hm-soft mb-4 mt-1">Well done! Take the level test to see if you are ready to move up.</p>
            <Link to="/assessment" className="hm-go">
              Take the level test
            </Link>
          </>
        ) : (
          <p className="hm-soft">{isError ? "Your lessons could not be loaded. Please try again." : "Finding your next lesson…"}</p>
        )}
      </section>

      <section className="hm-panel">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
          <h2>Today</h2>
          <p className="hm-soft">{finished === 2 ? "All done. Well done!" : `${finished} of 2 done`}</p>
        </div>
        <div className="hm-goals">
          <button type="button" className="hm-tile" onClick={openTalk}>
            <Goal name="Talk" text={`${spoken} of ${goal} min`} done={(practice?.talk_seconds ?? 0) / 60 / goal} />
          </button>
          <Link to={next ? `/lessons/${next.id}` : "/lessons"} className="hm-tile">
            <Goal
              name="Lesson"
              text={lessonsToday ? `${lessonsToday} done` : "Not yet"}
              done={lessonsToday ? 1 : 0}
            />
          </Link>
        </div>
        {practice ? <Week practice={practice} /> : null}
        <div className="mt-3 flex flex-wrap gap-x-6">
          <Link to="/vocabulary" className="hm-line">
            Look at your words
          </Link>
          <Link to="/pronunciation" className="hm-line">
            Practise sounds
          </Link>
          <Link to="/settings" className="hm-line">
            Change my goal
          </Link>
        </div>
      </section>
    </>
  );
}
