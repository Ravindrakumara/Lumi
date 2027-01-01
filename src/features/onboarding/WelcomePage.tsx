import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { useRef, useState, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import Spinner from "../../components/atoms/Spinner";
import { BANDS } from "../../constants/cefr";
import { NATIVE_LANGUAGE_OPTIONS, REASONS } from "../../constants/onboarding";
import { useDayTime } from "../../hooks/useDayTime";
import { stageOf, useMyProfile, useSaveProfile } from "../../hooks/useMyProfile";
import type { Profile, ProfileUpdateRequest } from "../../types";
import RoadScene from "../home/RoadScene";
import type { Walker } from "../home/road";
import "../home/home.css";
import FirstTalk from "./FirstTalk";
import "./welcome.css";

// Matches the backend's enforced minimum (profiles.age CHECK constraint).
const MIN_AGE = 5;
const MAX_AGE = 120;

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
  const [age, setAge] = useState(profile.age ? String(profile.age) : "");
  const [ageError, setAgeError] = useState("");
  const [spoke, setSpoke] = useState(false);

  const at = SCREENS.indexOf(screen);
  const next = () => setScreen(SCREENS[at + 1]);

  /** Every answer is kept at once, so closing the page loses nothing. */
  const keep = (answer: ProfileUpdateRequest) => save.mutate(answer, { onSuccess: next });
  const finish = () =>
    save.mutate({ onboarding_completed: true }, { onSuccess: () => navigate("/assessment", { replace: true }) });

  function saveAge(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(age);
    if (!Number.isInteger(value) || value < MIN_AGE || value > MAX_AGE) {
      return setAgeError(`Please write a number from ${MIN_AGE} to ${MAX_AGE}.`);
    }
    setAgeError("");
    keep({ age: value });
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
        <h1>How old are you?</h1>
        <p id="age-help">Then I choose the right words for you.</p>
        <div className="wl-type">
          <input
            id="welcome-age"
            type="number"
            inputMode="numeric"
            aria-label="Your age"
            aria-describedby={ageError ? "age-error" : "age-help"}
            aria-invalid={Boolean(ageError)}
            value={age}
            onChange={(e) => setAge(e.target.value)}
          />
          <button type="submit" className="hm-go" disabled={save.isPending}>
            Next
          </button>
        </div>
        {ageError ? (
          <p id="age-error" role="alert">
            {ageError}
          </p>
        ) : null}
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
          read and write a little. It takes about 25 minutes. It is not a school exam, and you can rest after the talk.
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
          {save.isError ? <p role="alert">Lumi could not save this. Check the internet and try again.</p> : null}
        </section>
      </main>
    </div>
  );
}
