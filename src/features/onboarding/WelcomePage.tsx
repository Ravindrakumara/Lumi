import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { useRef, useState, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Spinner from "../../components/atoms/Spinner";
import BirthDateField from "../../components/molecules/BirthDateField";
import { BANDS } from "../../constants/cefr";
import { NATIVE_LANGUAGE_OPTIONS, REASONS } from "../../constants/onboarding";
import { useDayTime } from "../../hooks/useDayTime";
import { stageOf, useMyProfile, useSaveProfile } from "../../hooks/useMyProfile";
import type { Profile, ProfileUpdateRequest } from "../../types";
import { problemOf } from "../../utils/problem";
import RoadScene from "../home/RoadScene";
import type { Walker } from "../home/road";
import "../home/home.css";
import FirstTalk from "./FirstTalk";
import "./welcome.css";

const SCREENS = ["hello", "reason", "language", "age", "walker", "talk", "level"] as const;
type Screen = (typeof SCREENS)[number];

/** The first minutes with Lumi: hello, one easy question at a time, and a first
 * talk. No prices and no test before that. The app tour (AppTour.tsx) shows the
 * rest on the learner's first visit to Home. */
export default function WelcomePage() {
  const { data: profile } = useMyProfile();
  if (!profile) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-ink-950">
        <Spinner size={28} />
      </div>
    );
  }
  return <Welcome profile={profile} />;
}

function Welcome({ profile }: { profile: Profile }) {
  const navigate = useNavigate();
  const save = useSaveProfile();
  const time = useDayTime();
  const voiceRef = useRef(0);
  // Fixed at the start: finishing the welcome goes to the level test, not Home.
  const [alreadyDone] = useState(profile.onboarding_completed);
  const [screen, setScreen] = useState<Screen>(profile.walker ? "talk" : "hello");
  const [born, setBorn] = useState(profile.birth_date ?? "");
  const [spoke, setSpoke] = useState(false);

  // Younger children talk and listen only.
  const small = profile.age != null && profile.age < 8;

  const at = SCREENS.indexOf(screen);
  const next = () => setScreen(SCREENS[at + 1]);

  /** Every answer is kept at once, so closing the page loses nothing. */
  const keep = (answer: ProfileUpdateRequest) => save.mutate(answer, { onSuccess: next });
  const finish = () =>
    save.mutate({ onboarding_completed: true }, { onSuccess: () => navigate("/assessment", { replace: true }) });

  function saveAge(e: React.FormEvent) {
    e.preventDefault();
    if (born) keep({ birth_date: born });
  }

  const choice = (name: string, answer: ProfileUpdateRequest) => (
    <button key={name} type="button" className="hm-item" disabled={save.isPending} onClick={() => keep(answer)}>
      <span>{name}</span>
    </button>
  );
  const skip = (
    <button type="button" className="hm-line" onClick={next}>
      Skip this question
    </button>
  );

  const screens: Record<Screen, ReactNode> = {
    hello: (
      <>
        <h1>Hello, I am Lumi, your English teacher</h1>
        <p>You talk. I listen, and I help you with small tips. You can make mistakes here. Nobody laughs.</p>
        <button type="button" className="hm-go" onClick={next}>
          I am ready
        </button>
      </>
    ),
    reason: (
      <>
        <h1>Why do you learn English?</h1>
        <div className="hm-list">
          {REASONS.map(({ name, goal, aim }) => choice(name, { learning_goals: [goal], learning_aim: aim }))}
        </div>
        {skip}
      </>
    ),
    language: (
      <>
        <h1>What is your first language?</h1>
        <div className="hm-list wl-two">
          {NATIVE_LANGUAGE_OPTIONS.map(({ value, label }) => choice(label, { native_language: value }))}
        </div>
        {skip}
      </>
    ),
    age: (
      <form onSubmit={saveAge} noValidate>
        <h1>When were you born?</h1>
        <p>Then I choose the right questions and words for your age. Only you can see this date.</p>
        <BirthDateField id="welcome-birth" value={born} onChange={setBorn} />
        <button type="submit" className="hm-go" disabled={save.isPending || !born}>
          Next
        </button>
        {skip}
      </form>
    ),
    walker: (
      <>
        <h1>Who will walk with you?</h1>
        <p>This person walks your road and shows how far you are.</p>
        <div className="flex gap-3">
          {(["girl", "boy"] as Walker[]).map((who) => (
            <button key={who} type="button" className="hm-go" disabled={save.isPending} onClick={() => keep({ walker: who })}>
              {who === "girl" ? "Girl" : "Boy"}
            </button>
          ))}
        </div>
      </>
    ),
    talk: (
      <FirstTalk
        voiceRef={voiceRef}
        onDone={(did) => {
          setSpoke(did);
          next();
        }}
      />
    ),
    level: (
      <>
        <h1>{spoke ? "You had your first talk in English!" : "Now we find your level"}</h1>
        <p>
          {spoke ? "That was the hardest step. " : ""}Next, we find your level, so every lesson fits you. First we talk, then you
          {small ? "listen a little. It takes about 10 minutes" : "listen, read and write a little. It takes about 30 minutes"}. It is not a school exam, and you can rest after the talk.
        </p>
        <button type="button" className="hm-go" disabled={save.isPending} onClick={finish}>
          Find my level
        </button>
      </>
    ),
  };

  if (alreadyDone) return <Navigate to="/" replace />;

  return (
    <div className="hm wl">
      <RoadScene
        level={Math.max(0, BANDS.indexOf(profile.cefr_level ?? "A1"))}
        part={0}
        walker={profile.walker ?? null}
        stage={stageOf(profile.age)}
        time={time.index}
        talking={screen === "talk"}
        wholeRoad={false}
        strip={false}
        lanterns={null}
        covered={false}
        voiceRef={voiceRef}
      />
      <strong className="wl-name">Lumi</strong>
      <main className="hm-main">
        <section key={screen} className="hm-panel wl-panel">
          {at < 1 || screen === "level" || screen === "talk" ? null : (
            <button type="button" className="hm-line wl-back" onClick={() => setScreen(SCREENS[at - 1])}>
              <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" /> Back
            </button>
          )}
          {screens[screen]}
          {save.isError ? <p role="alert">{problemOf(save.error)}</p> : null}
        </section>
      </main>
    </div>
  );
}
