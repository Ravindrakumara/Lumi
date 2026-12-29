import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { lessonsApi } from "../../api/lessonsApi";
import { profileApi } from "../../api/profileApi";
import Spinner from "../../components/atoms/Spinner";
import { topicOf } from "../../components/organisms/LessonCard";
import LessonGrid from "../../components/organisms/LessonGrid";
import { BANDS, BAND_NAMES } from "../../constants/cefr";
import { useSettingsStore } from "../../store/settingsStore";
import { nextLesson } from "./nextLesson";

export default function LessonsPage() {
  // Shared with the Settings page's lesson filter.
  const band = useSettingsStore((s) => s.lessonLevel);
  const setBand = useSettingsStore((s) => s.setLessonLevel);
  const syncLessonLevelOwner = useSettingsStore((s) => s.syncLessonLevelOwner);
  const navigate = useNavigate();

  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: profileApi.get });

  // Open on the learner's own measured band rather than whatever was last
  // chosen in this browser, which may have been a different account. An
  // unassessed learner has no band, so they get the whole ladder.
  useEffect(() => {
    if (profile) syncLessonLevelOwner(profile.user_id, profile.cefr_level ?? "all");
  }, [profile, syncLessonLevelOwner]);

  const { data, isLoading } = useQuery({
    queryKey: ["lessons", band],
    queryFn: () => lessonsApi.list(band === "all" ? "" : band),
    enabled: profile !== undefined,
  });

  // A lesson with no questions yet cannot be done, so learners do not see it.
  const lessons = (data ?? []).filter((lesson) => lesson.exercise_count > 0);
  const next = nextLesson(lessons, profile?.cefr_level);

  // Only the bands the learner has reached. A band above their level has
  // nothing they can open, so offering the tab would be offering an empty
  // page - the Journey strip is where the whole ladder stays visible.
  const reached = profile?.cefr_level ? BANDS.slice(0, BANDS.indexOf(profile.cefr_level) + 1) : BANDS;
  const bandOptions = [{ value: "all", label: "All" }, ...reached.map((b) => ({ value: b, label: b }))];

  // A band stored from before - a re-assessment can move someone down -
  // would otherwise filter the page to nothing with no tab to click back.
  useEffect(() => {
    if (band !== "all" && !reached.includes(band)) setBand("all", profile?.user_id);
  }, [band, reached, setBand, profile?.user_id]);

  const placement = profile?.cefr_level
    ? `${profile.cefr_level} · ${BAND_NAMES[profile.cefr_level] ?? ""}`
    : null;

  return (
    <>
      <header className="hm-banner">
        <div>
          <h1>Your lessons</h1>
          <p>
            {placement
              ? `You are at ${placement}. Finish a lesson to open the next one.`
              : "Take the level test to find your level."}
          </p>
        </div>
      </header>
      <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {bandOptions.map((opt) => {
          const isCurrent = opt.value === band;
          // The learner's own band is marked even when they are browsing
          // another one, so they never lose track of where they actually are.
          const isPlacement = opt.value === profile?.cefr_level;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => setBand(opt.value, profile?.user_id)}
              title={BAND_NAMES[opt.value] ?? "Every band"}
              className={`rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${
                isCurrent
                  ? "bg-brand-500 text-white"
                  : isPlacement
                    ? "border border-live-500 bg-white text-live-600 dark:bg-ink-900"
                    : "border border-slate-200 bg-white text-slate-500 hover:border-brand-100 hover:text-brand-600 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-400"
              }`}
            >
              {opt.label}
              {isPlacement && !isCurrent ? " ·" : ""}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <Spinner />
      ) : (
        <>
          {next ? (
            <section className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[24px] bg-brand-600 px-6 py-5 text-white">
              <div className="min-w-[220px] flex-1">
                <h2 className="font-display text-[23px] font-extrabold leading-tight">{next.title}</h2>
                <p className="mt-1 text-[15px] leading-snug">{next.description}</p>
                <p className="mt-2 text-[14px] text-brand-100">
                  {next.cefr_level} · {topicOf(next).label} · {next.duration_minutes} min
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/lessons/${next.id}`)}
                className="rounded-full bg-sky px-7 py-3 text-[16px] font-bold text-[#17303a] transition hover:brightness-105 focus-visible:outline-3 focus-visible:outline-white dark:bg-[#ffd257]"
              >
                Start this lesson →
              </button>
            </section>
          ) : null}
          <LessonGrid lessons={lessons} nextId={next?.id} onStart={(id) => navigate(`/lessons/${id}`)} />
        </>
      )}
      </div>
    </>
  );
}
