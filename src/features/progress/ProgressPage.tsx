import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { profileApi } from "../../api/profileApi";
import { progressApi } from "../../api/progressApi";
import SmallStep from "../home/SmallStep";
import GrowthPanel from "./GrowthPanel";
import SkillLevels from "./SkillLevels";
import { dailyApi } from "../../api/dailyApi";
import { BANDS, BAND_NAMES } from "../../constants/cefr";

export default function ProgressPage() {
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: profileApi.get });
  const { data: progress, isError } = useQuery({ queryKey: ["progress"], queryFn: () => progressApi.summary() });
  const { data: achievements } = useQuery({
    queryKey: ["achievements"],
    queryFn: () => progressApi.achievements(),
  });

  const { data: weekly } = useQuery({ queryKey: ["weekly"], queryFn: dailyApi.weekly, staleTime: Infinity });

  const level = profile?.cefr_level ?? "";
  const above = BANDS[BANDS.indexOf(level) + 1];
  const summary = progress?.summary;
  const weak = progress?.recommendations.weak_topics ?? [];

  return (
    <>
      <section className="hm-panel">
        <h2>
          {level} {BAND_NAMES[level]}
        </h2>
        <p className="hm-soft">
          {above ? `The gold road is behind you. ${above} is your next stop.` : "You are at the top of the mountain."}
        </p>
        <SkillLevels />
        <Link to="/assessment" className="hm-go mt-5">
          Take the level test again
        </Link>
      </section>

      <SmallStep />

      <GrowthPanel />

      {weekly && (weekly.open || weekly.last) ? (
        <section className="hm-panel">
          <h2>Your weekly check</h2>
          <p className="hm-soft">
            {weekly.last ? `Last time you had ${weekly.last.right} of ${weekly.last.total} right.` : "Ten easy minutes show what you remember."}
          </p>
          {weekly.open ? (
            <Link to="/weekly" className="hm-go mt-4">
              Start this week's check
            </Link>
          ) : null}
        </section>
      ) : null}

      <section className="hm-panel">
        <h2>Your lessons</h2>
        {isError ? <p className="hm-soft">Your results could not be loaded. Please try again.</p> : null}
        {summary ? (
          <>
            <dl className="hm-facts">
              <div>
                <dt>Finished</dt>
                <dd>{summary.lessons_completed}</dd>
              </div>
              <div>
                <dt>Accuracy</dt>
                <dd>{summary.accuracy_rate}%</dd>
              </div>
              <div>
                <dt>Points</dt>
                <dd>{summary.total_score}</dd>
              </div>
            </dl>
            <p className="hm-soft mt-3">
              {summary.lessons_started === 0
                ? "Finish your first lesson to see your results here."
                : weak.length
                  ? `Work on next: ${weak.join(", ")}.`
                  : "No weak topics right now. Keep going!"}
            </p>
          </>
        ) : null}
        {progress?.lessons.length ? (
          <details className="mt-2">
            <summary className="hm-line cursor-pointer">See every lesson</summary>
            <ul className="hm-list mt-2">
              {progress.lessons.map((item) => (
                <li key={item.lesson_id}>
                  <Link to={`/lessons/${item.lesson_id}`} className="hm-item">
                    <span>
                      {item.title}
                      <small>
                        {item.is_completed ? "Done" : "Started"}, {item.score} of {item.max_score} points
                      </small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      {achievements?.length ? (
        <section className="hm-panel">
          <h2>Achievements</h2>
          <ul className="hm-list mt-3">
            {achievements.map((item) => (
              <li key={item.title} className={`hm-item ${item.status === "done" ? "" : "hm-later"}`}>
                <span className={`hm-star ${item.status === "done" ? "hm-won" : ""}`} aria-hidden="true">
                  ★
                </span>
                <span>
                  {item.title}
                  <small>{item.description}</small>
                </span>
                <b>{item.status === "done" ? "Won" : item.progress}</b>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
