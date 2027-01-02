import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { assessmentApi } from "../../api/assessmentApi";
import { levelTestApi, type Skill } from "../../api/levelTestApi";
import { myDataApi } from "../../api/myDataApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Input from "../../components/atoms/Input";
import ChatBubble from "../../components/molecules/ChatBubble";
import WhatWeSave from "../../components/molecules/WhatWeSave";
import { stageOf, useMyProfile, useSaveProfile } from "../../hooks/useMyProfile";
import { useVoiceConversation } from "../../hooks/useVoiceConversation";
import { useVoicePlayback } from "../../hooks/useVoicePlayback";
import type { AcousticFeatures, AssessmentResult, AssessmentTurn, TalkTask } from "../../types";
import { BANDS } from "../../constants/cefr";
import { ListeningPart, ReadingPart, TypingPart } from "./LaterParts";
import "./levelTest.css";
import LevelScene, { type Joy } from "./scene/LevelScene";
import LightBall from "./scene/LightBall";
import type { Walker } from "./scene/world";
import { usedUp } from "../../utils/plans";

const DIMENSIONS: { key: keyof AssessmentResult; label: string }[] = [
  { key: "vocabulary", label: "Words" },
  { key: "grammar_accuracy", label: "Grammar" },
  { key: "sentence_complexity", label: "Sentences and ideas" },
  { key: "fluency_hesitation", label: "Keeping the talk going" },
  { key: "pronunciation", label: "Clear voice" },
  { key: "listening", label: "Understanding my questions" },
];

const PHASE_LABEL: Record<string, string> = {
  idle: "Tap to start talking",
  listening: "Listening…",
  transcribing: "One moment…",
  responding: "Lumi's replying…",
};

/** The stops on the mountain, in order. */
const TALK = 0;
const READ = 1;
const TYPE = 2;
const TOP = 3;

/** What the learner does. Listening and reading share one stop, so the signs alone would look like three parts. */
const PARTS = ["Talk", "Listen", "Read", "Write"];

const SKILLS = ["speaking", "listening", "reading", "writing"];
const GOES_ON_MS = 36 * 3600 * 1000;

/** The part after the last one that was done today or yesterday; 0 for a new test. */
function nextPart(skills: Skill[], reads: boolean): number {
  const recent = new Date(Date.now() - GOES_ON_MS).toISOString().slice(0, 10);
  const day = (part: number) => skills.find((skill) => skill.key === SKILLS[part] && !skill.from_talk)?.day ?? "";
  for (let part = reads ? 3 : 1; part > 0; part -= 1) {
    if (day(part - 1) >= recent && day(part) < day(part - 1)) return part;
  }
  return 0;
}

/** Younger children talk and listen only. */
const READS_FROM = 8;

/** How long the learner may be quiet before their turn ends. */
const QUIET_MS = { talk: 3500, picture: 5000, topic: 7000 };
const ALONE_SECONDS = 60;

const WALKING = ["", "Well done! Let us walk on, and listen.", "Well done! Let us walk to Write.", "Well done! Let us walk to the top."];

const FADE_MS = 420;

/** Time to enjoy the flowers and read the level before the dashboard opens. */
const TOP_SECONDS = 12;
/** How long the "Lumi" cover takes to close (see .lt-cover). */
const COVER_MS = 2200;

/** One minute to talk alone. It only shows the time: nothing stops at the end. */
function AloneTimer({ running }: { running: boolean }) {
  const [spent, setSpent] = useState(0);
  useEffect(() => {
    if (!running || spent >= ALONE_SECONDS) return;
    const timer = setTimeout(() => setSpent(spent + 1), 1000);
    return () => clearTimeout(timer);
  }, [running, spent]);
  const left = ALONE_SECONDS - spent;
  return (
    <div className="lt-alone">
      <i aria-hidden="true">
        <i style={{ width: `${(100 * spent) / ALONE_SECONDS}%` }} />
      </i>
      <p>{left ? `${left} seconds. Keep talking, you can also say simple things.` : "One minute! Finish your idea, or say more."}</p>
    </div>
  );
}

/** Opens the dashboard by itself, unless the learner stops the clock. */
function DashboardTimer({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(TOP_SECONDS);
  useEffect(() => {
    if (left === 0) {
      onDone();
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);
  return <p className="lt-note">Your dashboard opens in {left} seconds.</p>;
}

/** Shows one thing at a time: the old one fades out before the new one fades in. */
function FadeSwap({ id, children }: { id: string; children: ReactNode }) {
  const [shownId, setShownId] = useState(id);
  const leaving = shownId !== id;
  // The last thing shown before the change, so that is what fades out.
  const lastRef = useRef(children);
  useEffect(() => {
    if (!leaving) lastRef.current = children;
  });
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setShownId(id), FADE_MS);
    return () => clearTimeout(timer);
  }, [id, leaving]);
  return (
    <div key={shownId} className={`lt-swap ${leaving ? "lt-away" : ""}`} inert={leaving}>
      {leaving ? lastRef.current : children}
    </div>
  );
}

/** Lumi's words arrive one after another, out of a soft blur. */
function Words({ text }: { text: string }) {
  return (
    <p key={text} className="lt-say" aria-live="polite">
      {text.split(" ").map((word, i) => (
        <span key={i} style={{ animationDelay: `${Math.min(i, 24) * 0.06}s` }}>
          {word}{" "}
        </span>
      ))}
    </p>
  );
}

/** AC-1/AC-3: this is the very first thing a learner sees after plan
 * selection, before any lesson content - and it deliberately looks like
 * an ordinary conversation, never a visible test/quiz screen.
 *
 * Voice-first by design, not a manual push-to-talk-then-click-send
 * toggle next to a text box - AC-6 needs pronunciation measured "during
 * the conversation", which only reliably happens if voice is the
 * natural default a learner falls into, not an easy-to-skip option next
 * to typing. Modeled directly on VoiceModePage.tsx's hands-free loop
 * (same useVoiceConversation hook, includeAcousticFeatures: true) so
 * the phase (listening/thinking/replying) is always visible - the
 * earlier push-to-talk version left learners unsure whether anything
 * was happening at all. Typing is still available as an explicit
 * fallback (mic-unsupported browsers, or just personal preference), one
 * tap away via "Prefer to type?".
 *
 * See app/assessment_engine.py for the actual conversation/grading
 * logic; this component is a thin UI over it. */
export default function AssessmentPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [transcript, setTranscript] = useState<AssessmentTurn[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [preferTyping, setPreferTyping] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);
  const [walker, setWalker] = useState<Walker | null>(null);
  // `stop` is where the walker should be, `reached` where they really are. A
  // part opens only when both agree, so nothing opens before they arrive.
  const [stop, setStop] = useState(TALK);
  const [reached, setReached] = useState(TALK);
  const [ready, setReady] = useState(false);
  const [levels, setLevels] = useState<{ listening?: string; reading?: string; typing?: string }>({});
  const [finishing, setFinishing] = useState(false);
  const [staying, setStaying] = useState(false);
  const [joy, setJoy] = useState<Joy | null>(null);
  const cheer = (level: string) => setJoy({ level, big: false });
  const handleReady = useCallback(() => setReady(true), []);
  // Someone who already has a level need not redo speaking to reach the other parts.
  const { data: profile, isLoading: profileLoading } = useMyProfile();
  const saveProfile = useSaveProfile();
  const reads = profile?.age == null || profile.age >= READS_FROM;
  // The part (see PARTS) where a learner who left goes on. An open one comes first, because its clock runs.
  const { data: leftAt } = useQuery({
    queryKey: ["level-test", "left-at"],
    queryFn: async () => {
      const [{ skills }, reading, typing] = await Promise.all([levelTestApi.skills(), levelTestApi.clock("reading"), levelTestApi.clock("typing")]);
      return typing.open ? 3 : reading.open ? 2 : nextPart(skills, reads);
    },
    enabled: Boolean(profile?.cefr_level),
    staleTime: Infinity, // only what was open when the page opened
    gcTime: 0,
  });

  const readingNow = Boolean(levels.listening) || (leftAt ?? 0) >= 2;
  const part = stop === TYPE ? 3 : stop === READ ? (readingNow ? 2 : 1) : 0;
  // Parts that were done before "Finish later" belong in the result too.
  const { data: saved } = useQuery({
    queryKey: ["level-test", "skills"],
    queryFn: levelTestApi.skills,
    enabled: stop === TOP,
    staleTime: 0,
  });
  const levelOf = (key: string) => saved?.skills.find((skill) => skill.key === key)?.level;

  // Nothing is asked before the learner knows what is saved.
  const { data: notice, isLoading: noticeLoading } = useQuery({
    queryKey: ["my-data", "notice"],
    queryFn: myDataApi.notice,
    staleTime: Infinity,
  });
  const readNotice = useMutation({
    mutationFn: myDataApi.noticeRead,
    onSuccess: () => queryClient.setQueryData(["my-data", "notice"], { keep_days: notice?.keep_days ?? 0, read: true }),
  });

  const { isLoading, isError: startFailed, error: startError } = useQuery({
    queryKey: ["assessment-start"],
    enabled: Boolean(notice?.read),
    queryFn: async () => {
      const session = await assessmentApi.start();
      setSessionId(session.id);
      setTranscript(session.transcript);
      taskRef.current = session.transcript.filter((turn) => turn.role === "assistant").at(-1)?.task ?? null;
      return session;
    },
  });

  const taskRef = useRef<TalkTask | null>(null);
  const respondMutation = useMutation({
    mutationFn: ({ message, acousticFeatures }: { message: string; acousticFeatures?: AcousticFeatures }) =>
      assessmentApi.respond(sessionId!, message, acousticFeatures),
    onSuccess: (data) => {
      taskRef.current = data.task;
      setTranscript((prev) => [...prev, { role: "assistant", text: data.reply, task: data.task }]);
      if (data.completed && data.result) {
        completedRef.current = true;
        setResult(data.result);
        cheer(data.result.cefr_level); // while Lumi says goodbye
        // The dashboard gate (LearnerLayout) reads profile.cefr_level -
        // invalidate it now so navigating there doesn't show a stale
        // "still gated" redirect back to this page.
        queryClient.invalidateQueries({ queryKey: ["profile"] });
        queryClient.invalidateQueries({ queryKey: ["level-test", "skills"] });
      }
    },
  });

  // The orb and the caption always claimed Lumi was "replying", but
  // nothing was ever spoken - the page only ever captured audio. A
  // placement assessment that talks back is also a better elicitation:
  // an A1 learner may not be able to read the question they are meant to
  // answer aloud.
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  mutedRef.current = muted;
  const playback = useVoicePlayback({
    // No voice left today: close the mic instead of carrying on unheard.
    onQuotaExceeded: (message) => {
      conversation.stopConversation();
      setVoiceError(message);
    },
  });

  const conversation = useVoiceConversation({
    includeAcousticFeatures: true,
    // Generous on purpose: a learner being assessed pauses to think, and
    // the default cut them off mid-sentence so the engine graded half an
    // answer. See useVoiceActivityDetection for the reasoning.
    silenceDurationMs: () => QUIET_MS[taskRef.current?.kind ?? "talk"],
    onUtterance: async (text, acousticFeatures) => {
      setVoiceError(null); // speech came through, so an earlier failure is over
      setTranscript((prev) => [...prev, { role: "user", text }]);
      const data = await respondMutation.mutateAsync({ message: text, acousticFeatures });
      // Awaited deliberately: the hook does not listen again until this
      // resolves, and speak() resolves on the audio's "ended" event. Fire
      // it without awaiting and the microphone reopens mid-sentence and
      // transcribes Lumi as the learner.
      if (!mutedRef.current) await playback.speak(data.reply);
      // The engine itself decides when the assessment is done (AC-7) -
      // once it does, stop the hands-free loop so the mic doesn't stay
      // hot on the result screen.
      if (completedRef.current) {
        conversation.stopConversation();
        setStop(READ);
      }
    },
    onError: (message) => {
      if (!conversation.isActive) setVoiceError(message);
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [transcript]);

  useEffect(() => {
    return () => conversation.stopConversation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const message = draft.trim();
    if (!message || respondMutation.isPending) return;
    setTranscript((prev) => [...prev, { role: "user", text: message }]);
    setDraft("");
    respondMutation
      .mutateAsync({ message })
      .then(async (data) => {
        if (!mutedRef.current) await playback.speak(data.reply);
        else if (completedRef.current) await new Promise((resolve) => setTimeout(resolve, 3000)); // time to read goodbye
        if (completedRef.current) setStop(READ);
      })
      .catch(() => setVoiceError("Lumi could not answer. Please send it again."));
  }

  // Never leave a learner behind a dark screen because a file is slow to load.
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 12000);
    return () => clearTimeout(timer);
  }, []);

  const phase = conversation.isActive ? conversation.phase : "idle";
  const lastTurn = transcript.filter((turn) => turn.role === "assistant").at(-1);
  const lastLumi = lastTurn?.text;
  const task = result ? null : lastTurn?.task;
  const lastLearner = transcript.filter((turn) => turn.role === "user").at(-1)?.text;
  const typed = preferTyping || !conversation.isSupported;
  const walking = reached !== stop;
  const opened = ready && !isLoading && !profileLoading && !noticeLoading;

  function toggleTalking() {
    if (conversation.isActive) {
      conversation.stopConversation();
    } else {
      setVoiceError(null);
      playback.stop(); // or the microphone would hear Lumi's greeting
      conversation.startConversation();
    }
  }

  /** Lumi says the first question aloud too. It waits for this click because
   * browsers block sound until the learner has touched the page. */
  function chooseWalker(choice: Walker) {
    setWalker(choice);
    if (choice !== profile?.walker) saveProfile.mutate({ walker: choice }); // the same walker goes on along the road
    if (leftAt) return setStop(leftAt === 3 ? TYPE : READ);
    if (lastLumi && !mutedRef.current) void playback.speak(lastLumi);
  }

  function skipToReading() {
    conversation.stopConversation();
    playback.stop();
    setStop(READ);
  }

  function goToDashboard() {
    queryClient.invalidateQueries({ queryKey: ["level-test", "skills"] });
    navigate("/", { replace: true });
  }

  /** From the top: the scene fades into the Lumi name, then the dashboard opens. */
  function finish() {
    setFinishing(true);
    setTimeout(goToDashboard, COVER_MS);
  }

  const finishLater = (
    <button type="button" className="lt-link" onClick={goToDashboard}>
      Finish later
    </button>
  );

  function renderInterview() {
    return (
      <>
        {/* The ball is Lumi: it lights up while Lumi speaks. The learner's own
            voice moves the walker's mouth instead (see LevelScene). */}
        <button
          type="button"
          className={`lt-ball-button ${task?.picture ? "lt-small" : ""}`}
          disabled={!sessionId || typed || Boolean(result)}
          aria-pressed={conversation.isActive}
          aria-label={PHASE_LABEL[phase]}
          onClick={toggleTalking}
        >
          <LightBall levelRef={playback.levelRef} />
        </button>

        {task?.picture ? <img className="lt-picture" src={`/level-test/${task.picture}`} alt="The picture that you talk about" /> : null}
        {lastLumi ? <Words text={lastLumi} /> : null}
        {task?.kind === "topic" && !typed ? <AloneTimer key={task.id} running={phase === "listening"} /> : null}
        {lastLearner ? <p className="lt-note">You said: “{lastLearner}”</p> : null}

        {result ? (
          // Normally the walk starts by itself once Lumi has said goodbye.
          <button type="button" className="lt-main" onClick={skipToReading}>
            Walk on →
          </button>
        ) : typed ? (
          <form className="lt-row lt-form" onSubmit={handleSubmit}>
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your reply…"
              disabled={respondMutation.isPending || !sessionId}
            />
            <Button type="submit" loading={respondMutation.isPending} className="px-4">
              Send
            </Button>
          </form>
        ) : (
          <>
            <p className="lt-note" role="status">
              {PHASE_LABEL[phase]}
            </p>
            <div className="lt-row">
              <button type="button" className="lt-main" disabled={!sessionId} onClick={toggleTalking}>
                {conversation.isActive ? "Pause" : "🎤 Start talking"}
              </button>
              {/* Ending a turn by hand. The silence timer still works, but a
                  learner who knows they have finished should not have to sit
                  through it - and one who trailed off should not be cut short
                  because of it. */}
              {conversation.isActive && phase === "listening" ? (
                <button type="button" className="lt-second" onClick={conversation.endTurn}>
                  Done speaking →
                </button>
              ) : null}
            </div>
          </>
        )}

        {voiceError || startFailed ? (
          <p className="lt-error" role="alert">
            {voiceError ?? usedUp(startError) ?? "Lumi could not start. Please check your internet and open this page again."}
          </p>
        ) : null}

        {/* Stop cancels this reply; mute keeps Lumi silent for the rest of the
            assessment. Both matter: a learner may want quiet now without giving
            up spoken questions entirely. */}
        <div className="lt-row">
          {playback.isSpeaking ? (
            <button type="button" className="lt-link" onClick={playback.stop}>
              ■ Stop
            </button>
          ) : null}
          <button
            type="button"
            className="lt-link"
            aria-pressed={muted}
            onClick={() => {
              const next = !muted;
              setMuted(next);
              // Muting mid-sentence should silence what is playing now, not
              // just the next reply.
              if (next) playback.stop();
            }}
          >
            {muted ? "🔇 Muted" : "🔊 Sound on"}
          </button>
          {conversation.isSupported && !result ? (
            <button
              type="button"
              className="lt-link"
              onClick={() => {
                if (!preferTyping) conversation.stopConversation();
                setPreferTyping(!preferTyping);
              }}
            >
              {preferTyping ? "Use voice" : "Prefer to type?"}
            </button>
          ) : null}
          {profile?.cefr_level && !result ? (
            <button type="button" className="lt-link" onClick={skipToReading}>
              {reads ? "Go to Listening, Reading and Writing" : "Go to Listening"} →
            </button>
          ) : null}
        </div>

        {transcript.length > 1 ? (
          <details className="lt-talk">
            <summary>Our talk so far</summary>
            <div ref={scrollRef} className="space-y-3">
              {transcript.map((turn, i) => (
                <ChatBubble key={i} role={turn.role} text={turn.text} />
              ))}
            </div>
          </details>
        ) : null}
      </>
    );
  }

  function renderTop() {
    const overall = profile?.cefr_level ?? result?.cefr_level;
    const spoke = result ? result.fluency_hesitation.score != null : Boolean(levelOf("speaking"));
    const rows = [
      [result && !spoke ? "Your typed talk" : "Speaking", result?.cefr_level ?? levelOf("speaking")],
      ["Listening", levels.listening ?? levelOf("listening")],
      ["Reading", levels.reading ?? levelOf("reading")],
      ["Writing", levels.typing ?? levelOf("writing")],
    ].slice(0, reads ? 4 : 2);
    return (
      <>
        <Words text="You did it! You are at the top." />
        <div className="lt-card">
          <p className="lt-note">Your English level</p>
          <p className="lt-level">{overall}</p>
          {result?.capped_at_max ? <Badge tone="brand">Top level - advanced content unlocked</Badge> : null}
          {rows.map(([label, level]) => (
            <p key={label} className="lt-score">
              <span>{label}</span>
              <b>{level ?? "Not tested"}</b>
            </p>
          ))}
          {saved && !spoke ? <p className="lt-note">You typed in the talk, so you have no speaking level yet. Talk with me next time to get one.</p> : null}
          {result ? (
            <details onToggle={() => setStaying(true)}>
              <summary>{spoke ? "More about your speaking" : "More about your typed talk"}</summary>
              {DIMENSIONS.map(({ key, label }) => {
                const dim = result[key] as { score: number | null; evidence: string } | null | undefined;
                return (
                  <div key={key}>
                    <p className="lt-score">
                      <span>{label}</span>
                      <b>{dim && dim.score !== null ? BANDS[dim.score - 1] : "Not tested"}</b>
                    </p>
                    {dim?.evidence ? <p className="lt-note">{dim.evidence}</p> : null}
                  </div>
                );
              })}
              {result.picture ? <p className="lt-note">{result.picture}</p> : null}
            </details>
          ) : null}
          {result?.low_confidence ? (
            <p className="lt-note">
              This result is a rough estimate - we didn't get quite enough to work with. You can retake the assessment
              any time from Settings.
            </p>
          ) : null}
        </div>
        <button type="button" className="lt-main" onClick={finish} disabled={finishing}>
          Continue to my dashboard →
        </button>
        {/* Without a level the dashboard would send the learner straight back here. */}
        {overall && !staying && !finishing ? (
          <>
            <DashboardTimer onDone={finish} />
            <button type="button" className="lt-link" onClick={() => setStaying(true)}>
              Stay here
            </button>
          </>
        ) : null}
      </>
    );
  }

  let view: { id: string; content: ReactNode };
  if (!opened) {
    view = { id: "wait", content: null };
  } else if (!notice?.read) {
    view = {
      id: "notice",
      content: (
        <>
          <Words text="Before we start: your words are yours." />
          <div className="lt-card">
            <WhatWeSave keepDays={notice?.keep_days ?? 0} />
          </div>
          {readNotice.isError ? <p className="lt-note">This did not work. Please try again.</p> : null}
          <button type="button" className="lt-main" disabled={readNotice.isPending} onClick={() => readNotice.mutate()}>
            I understand
          </button>
        </>
      ),
    };
  } else if (!walker) {
    view = {
      id: "walker",
      content: profile?.walker ? (
        <>
          <Words text={leftAt ? `Welcome back. Let us go on with part ${leftAt + 1}: ${PARTS[leftAt]}.` : "Hi, I am Lumi. Are you ready to walk with me?"} />
          <button type="button" className="lt-main" onClick={() => chooseWalker(profile.walker!)}>
            I am ready
          </button>
        </>
      ) : (
        <>
          <Words text="Hi, I am Lumi. Who will walk with you?" />
          <div className="lt-row">
            <button type="button" className="lt-main" onClick={() => chooseWalker("boy")}>
              Boy
            </button>
            <button type="button" className="lt-main" onClick={() => chooseWalker("girl")}>
              Girl
            </button>
          </div>
        </>
      ),
    };
  } else if (walking) {
    view = { id: `walk-${stop}`, content: <Words text={WALKING[stop]} /> };
  } else if (stop === TALK) {
    view = { id: "talk", content: renderInterview() };
  } else if (stop === READ) {
    view = {
      id: "read",
      content: (
        <>
          <div className="lt-part">
            {readingNow ? (
              <ReadingPart
                onResult={cheer}
                onDone={(reading) => {
                  setLevels((prev) => ({ ...prev, reading }));
                  setStop(TYPE);
                }}
              />
            ) : (
              <ListeningPart
                onResult={cheer}
                onDone={(listening) => {
                  setLevels((prev) => ({ ...prev, listening }));
                  if (!reads) setStop(TOP);
                }}
              />
            )}
          </div>
          {finishLater}
        </>
      ),
    };
  } else if (stop === TYPE) {
    view = {
      id: "type",
      content: (
        <>
          <div className="lt-part">
            <TypingPart
              onResult={cheer}
              onDone={(typing) => {
                setLevels((prev) => ({ ...prev, typing }));
                setStop(TOP);
              }}
            />
          </div>
          {finishLater}
        </>
      ),
    };
  } else {
    view = { id: "top", content: renderTop() };
  }

  return (
    <div className="lt-page dark">
      <h1 className="sr-only">Lumi</h1>
      <LevelScene
        walker={walker ?? profile?.walker ?? null}
        stage={stageOf(profile?.age)}
        stop={stop}
        talking={stop === TALK && conversation.isActive}
        levelRef={conversation.levelRef}
        onReady={handleReady}
        joy={joy}
        onArrive={(arrivedAt) => {
          setReached(arrivedAt);
          if (arrivedAt === TOP) setJoy({ level: profile?.cefr_level ?? result?.cefr_level ?? "A1", big: true });
        }}
      />
      {opened && walker && stop !== TOP ? (
        <ol className="lt-steps" aria-label="Parts of the test">
          {(reads ? PARTS : PARTS.slice(0, 2)).map((name, index) => (
            <li key={name} className={index < part ? "lt-done" : ""} aria-current={index === part ? "step" : undefined}>
              <b>{index < part ? "✓" : index + 1}</b> {name}
            </li>
          ))}
        </ol>
      ) : null}
      <main className="lt-panel">
        <FadeSwap id={view.id}>{view.content}</FadeSwap>
      </main>
      <div className={`lt-cover on ${opened && !finishing ? "lt-open" : ""}`} aria-hidden={opened}>
        <div>
          <p className="glow-name" aria-label="Lumi">
            <i>L</i>
            <i>u</i>
            <i>m</i>
            <i>i</i>
          </p>
          {opened ? null : <p role="status">Opening the mountain…</p>}
        </div>
      </div>
    </div>
  );
}
