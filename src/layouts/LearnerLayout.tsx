import { XMarkIcon } from "@heroicons/react/24/outline";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { lessonsApi } from "../api/lessonsApi";
import { profileApi } from "../api/profileApi";
import { subscriptionApi } from "../api/subscriptionApi";
import Spinner from "../components/atoms/Spinner";
import { BANDS, BAND_NAMES } from "../constants/cefr";
import LightBall from "../features/assessment/scene/LightBall";
import type { LearnerOutlet } from "../features/home/HomePage";
import RoadScene, { type Lanterns } from "../features/home/RoadScene";
import TalkBox from "../features/home/TalkBox";
import { useAuth } from "../hooks/useAuth";
import { useDayTime } from "../hooks/useDayTime";
import { stageOf } from "../hooks/useMyProfile";
import "../features/home/home.css";

/** `also` lists the pages that are reached from this menu item. */
const MENU: { to: string; label: string; also: string[]; icon: ReactNode }[] = [
  { to: "/", label: "Home", also: [], icon: <path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z" /> },
  {
    to: "/lessons",
    label: "Lessons",
    also: ["/pronunciation"],
    icon: <path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zm0 0V19" />,
  },
  { to: "/vocabulary", label: "Words", also: [], icon: <path d="M8 4h11v13H8zM5 7v13h11" /> },
  {
    to: "/progress",
    label: "Progress",
    also: ["/achievements"],
    icon: <path d="M3 19l6-11 4 6 2.500-4L21 19zM9 8V3l4 1.500L9 6" />,
  },
  {
    to: "/me",
    label: "Me",
    also: ["/profile", "/billing", "/reports", "/settings"],
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4.500 20c1-4 4-6 7.500-6s6.500 2 7.500 6" />
      </>
    ),
  },
];

/** These sit beside the picture; every other page needs the full width. */
const BESIDE_PICTURE = ["/", "/progress", "/me"];

export default function LearnerLayout() {
  // Every learner route goes through this layout, so this is the one place
  // that checks whether onboarding, plan choice and the level test are done.
  // Those pages are sibling top-level routes, so they never trigger it again.
  const { data: profile, isLoading: profileLoading } = useQuery({ queryKey: ["profile"], queryFn: profileApi.get });
  const { data: subscription, isLoading: subscriptionLoading } = useQuery({
    queryKey: ["subscription"],
    queryFn: subscriptionApi.getMine,
    enabled: Boolean(profile?.onboarding_completed),
    // Usage goes up as the learner talks, so keep it current.
    refetchInterval: 15_000,
  });
  const { data: lessons, isLoading: lessonsLoading } = useQuery({
    queryKey: ["lessons", "all"],
    queryFn: () => lessonsApi.list(),
    enabled: Boolean(profile?.cefr_level),
  });

  const { user } = useAuth();
  const time = useDayTime();
  const { pathname } = useLocation();
  const [talking, setTalking] = useState(false);
  const [invited, setInvited] = useState(true);
  const pageRef = useRef<HTMLDivElement>(null);
  const learnerVoice = useRef(0);
  const lumiVoice = useRef(0);
  const voice = useMemo(() => ({ learner: learnerVoice, lumi: lumiVoice }), []);
  const openTalk = useCallback(() => setTalking(true), []);
  const closeTalk = useCallback(() => setTalking(false), []);
  const [lanterns, setLanterns] = useState<Lanterns | null>(null);
  const outlet: LearnerOutlet = useMemo(() => ({ openTalk, setLanterns }), [openTalk]);

  // The server counts days in a row by the learner's own clock.
  const queryClient = useQueryClient();
  const savedZone = profile?.timezone;
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!savedZone || !zone || zone === savedZone) return;
    profileApi
      .update({ timezone: zone })
      .then((saved) => {
        queryClient.setQueryData(["profile"], saved);
        queryClient.invalidateQueries({ queryKey: ["practice"] });
      })
      .catch(() => {}); // Tried again on the next visit.
  }, [savedZone, queryClient]);

  useEffect(() => {
    pageRef.current?.scrollTo({ top: 0 });
  }, [pathname]);
  // Closing Progress or Me goes Home; closing a big page goes back to the
  // picture page it was opened from.
  const navigate = useNavigate();
  const openedFrom = useRef<string | null>(null);
  useEffect(() => {
    if (BESIDE_PICTURE.includes(pathname)) openedFrom.current = pathname;
  }, [pathname]);
  function closePage() {
    closeTalk();
    const inMe = MENU.some(({ to, also }) => to === "/me" && also.some((path) => pathname.startsWith(path)));
    if (besidePicture) navigate("/");
    else if (pathname.startsWith("/lessons/")) navigate("/lessons");
    else navigate(openedFrom.current ?? (inMe ? "/me" : "/"));
  }
  // Lumi's invitation leaves by itself, so it never stays over the cards.
  useEffect(() => {
    const timer = setTimeout(() => setInvited(false), 12_000);
    return () => clearTimeout(timer);
  }, []);

  if (profileLoading || (profile?.onboarding_completed && subscriptionLoading) || lessonsLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-ink-950">
        <Spinner size={28} />
      </div>
    );
  }
  if (profile && !profile.onboarding_completed) return <Navigate to="/onboarding" replace />;
  if (subscription && !subscription.plan_selected) return <Navigate to="/choose-plan" replace />;
  if (profile && !profile.cefr_level) return <Navigate to="/assessment" replace />;

  const level = profile?.cefr_level ?? "A1";
  const mine = (lessons ?? []).filter((l) => l.cefr_level === level && l.exercise_count > 0);
  const done = mine.filter((l) => l.is_completed).length;
  // Lessons bring the learner close to the next sign; the level test takes them past it.
  const part = mine.length ? (done / mine.length) * 0.8 : 0;
  const firstName = profile?.first_name || user?.name?.split(" ")[0];
  const besidePicture = BESIDE_PICTURE.includes(pathname);
  const onLanternRoad = pathname === "/pronunciation";

  return (
    <div ref={pageRef} className={`hm ${besidePicture ? "" : "hm-wide"} ${pathname === "/lessons" ? "hm-strip" : ""} ${onLanternRoad ? "hm-lane" : ""} ${onLanternRoad && lanterns?.morning ? "hm-dawn" : ""}`}>
      <RoadScene
        level={Math.max(0, BANDS.indexOf(level))}
        part={part}
        walker={profile?.walker ?? null}
        stage={stageOf(profile?.age)}
        time={time.index}
        talking={talking && besidePicture}
        wholeRoad={pathname === "/progress"}
        strip={pathname === "/lessons"}
        lanterns={onLanternRoad ? lanterns : null}
        covered={!besidePicture && !onLanternRoad && pathname !== "/lessons"}
        voiceRef={learnerVoice}
      />
      {besidePicture ? (
        <header className="hm-hello">
          <h1>
            {time.greeting}
            {firstName ? `, ${firstName}` : ""}!
          </h1>
          <p>
            {BAND_NAMES[level]}, {level}.{mine.length ? ` ${done} of ${mine.length} lessons done.` : ""}
          </p>
        </header>
      ) : null}

      <nav className="hm-menu" aria-label="Menu">
        <div className="hm-name" aria-hidden="true">
          Lumi
        </div>
        {MENU.map(({ to, label, also, icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            onClick={closeTalk}
            className={({ isActive }) => (isActive || also.some((path) => pathname.startsWith(path)) ? "hm-here" : "")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {icon}
            </svg>
            {label}
          </NavLink>
        ))}
      </nav>

      <main className="hm-main">
        {pathname === "/" ? null : (
          <button type="button" className="hm-close" onClick={closePage}>
            <XMarkIcon className="h-5 w-5" aria-hidden="true" />
            Close
          </button>
        )}
        <Outlet context={outlet} />
      </main>

      {talking ? <TalkBox subscription={subscription} voice={voice} onClose={closeTalk} /> : null}
      {invited && !talking && pathname === "/" ? (
        <button type="button" className="hm-ask" onClick={openTalk}>
          Shall we talk in English? Press the ball.
        </button>
      ) : null}
      {onLanternRoad ? null : (
        <button
          type="button"
          className="hm-ball"
          onClick={() => setTalking((open) => !open)}
          aria-expanded={talking}
          aria-label={talking ? "Close talk" : "Talk to Lumi"}
        >
          <LightBall levelRef={lumiVoice} />
          <b aria-hidden="true">{talking ? "Close" : "Talk"}</b>
        </button>
      )}
    </div>
  );
}
