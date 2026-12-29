import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { twistersApi, type Speed, type Twister, type TwisterResult } from "../../api/twistersApi";
import Spinner from "../../components/atoms/Spinner";
import { useAudioRecorder } from "../../hooks/useAudioRecorder";
import { usedUp } from "../../utils/plans";
import type { LearnerOutlet } from "../home/HomePage";
import SpeakBall from "./SpeakBall";
import "./lanterns.css";

const SPEEDS: { key: Speed; name: string; say: string }[] = [
  { key: "slow", name: "Slow", say: "Say it slowly. Every sound must be clear." },
  { key: "normal", name: "Normal", say: "Good! Now say it at a normal speed." },
  { key: "fast", name: "Fast", say: "Now say it fast. This part is only for fun!" },
];
const STEPS_AFTER = 2; // misses
/** The listener is sometimes wrong about a clear voice, so nobody is stuck. */
const GO_ON_AFTER = 3;
const LONGEST_MS = 15_000;

type Doing = "ready" | "listen" | "record" | "check";

/** Tongue twisters: hear it, then say it slowly, normally and fast. */
export default function TwisterPage() {
  const { setLanterns } = useOutletContext<LearnerOutlet>();
  const queryClient = useQueryClient();
  // The order stays the same while the learner practises.
  const { data, isError, refetch } = useQuery({ queryKey: ["twisters"], queryFn: twistersApi.list, staleTime: Infinity, gcTime: 0 });
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [doing, setDoing] = useState<Doing>("ready");
  const [result, setResult] = useState<TwisterResult | null>(null);
  const [misses, setMisses] = useState(0);
  const [heard, setHeard] = useState(false);
  const [problem, setProblem] = useState("");
  const player = useRef<HTMLAudioElement | null>(null);
  const lumiVoice = useRef(0);
  const twister: Twister | undefined = data?.twisters[at];
  const now = useRef("");
  now.current = `${twister?.id} ${speed}`;

  // The night road without a lit lantern.
  useEffect(() => {
    setLanterns({ lit: [], at: -1, morning: false, road: 1 });
    return () => setLanterns(null);
  }, [setLanterns]);

  const quiet = useCallback(() => {
    player.current?.pause();
    player.current = null;
    lumiVoice.current = 0;
  }, []);
  useEffect(() => quiet, [quiet]);

  const finish = useRef(() => {});
  const { start, stop, levelRef } = useAudioRecorder({
    onError: () => setProblem("Lumi cannot hear you. Please allow the microphone, then press the ball."),
    onSilence: () => finish.current(),
    silenceMs: 1500,
  });

  async function listen(key: Speed, step?: string) {
    if (!twister) return;
    quiet();
    setProblem("");
    setDoing("listen");
    const mine = now.current;
    try {
      const url = await queryClient.fetchQuery({
        queryKey: ["twister-sound", twister.id, key, step],
        queryFn: () => twistersApi.sound(twister.id, key, step),
        staleTime: Infinity,
      });
      if (now.current !== mine) return;
      const audio = new Audio(url);
      player.current = audio;
      lumiVoice.current = 0.6;
      await new Promise<void>((done, fail) => {
        audio.onended = audio.onpause = () => done();
        audio.onerror = () => fail(new Error("sound"));
        audio.play().catch(fail);
      });
      setHeard(true);
    } catch {
      setHeard(true); // The learner can still read it and speak.
      setProblem("The sound did not play. You can still read it and speak.");
    }
    lumiVoice.current = 0;
    setDoing((was) => (was === "listen" ? "ready" : was));
  }

  finish.current = async () => {
    if (!twister || doing !== "record") return;
    setDoing("check");
    const recording = await stop();
    if (!recording) return setDoing("ready");
    const mine = now.current;
    try {
      const said = await twistersApi.speak(twister.id, recording.blob);
      queryClient.invalidateQueries({ queryKey: ["practice"] });
      if (now.current !== mine) return;
      // Fast is only for fun, so nobody fails it.
      if (SPEEDS[speed].key === "fast" && said.heard) said.passed = true;
      setResult(said);
      if (said.heard && !said.passed) setMisses((n) => n + 1);
    } catch (error) {
      setProblem(usedUp(error) ?? "Lumi could not check this. Please press the ball and try again.");
    }
    setDoing("ready");
  };

  async function press() {
    if (doing === "record") return finish.current();
    quiet();
    setProblem("");
    setResult(null);
    setDoing("record");
    await start();
  }
  useEffect(() => {
    if (doing !== "record") return;
    if (problem) return setDoing("ready");
    const timer = setTimeout(() => finish.current(), LONGEST_MS);
    return () => clearTimeout(timer);
  }, [doing, problem]);

  function go(to: number, nextSpeed: number) {
    if (doing === "record") void stop();
    quiet();
    setAt(to);
    setSpeed(nextSpeed);
    setResult(null);
    setProblem("");
    setDoing("ready");
    setMisses(0);
    if (to !== at) setHeard(false);
  }

  if (!data || !twister) {
    return (
      <div className="ln">
        {isError ? (
          <div className="ln-mid">
            <h1>The tongue twisters did not open</h1>
            <button type="button" className="ln-go" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : (
          <Spinner size={28} />
        )}
      </div>
    );
  }

  const words = twister.text.split(" ");
  const step = SPEEDS[speed];
  const last = speed === SPEEDS.length - 1;
  const steps = result && !result.passed && misses >= STEPS_AFTER ? result.steps : null;
  const tip = !result
    ? step.say
    : !result.heard
      ? "Lumi did not hear these words. Listen again, then speak a little louder."
      : result.passed
        ? last
          ? "You did it! Was it funny?"
          : "Very clear!"
        : `Nearly! ${twister.how}`;
  const busy = doing === "record" || doing === "check";

  return (
    <div className="ln">
      <ol className="ln-speeds" aria-label="Three speeds">
        {SPEEDS.map(({ key, name }, i) => (
          <li key={key}>
            <button
              type="button"
              className={i < speed || (i === speed && result?.passed) ? "lit" : ""}
              aria-current={i === speed ? "step" : undefined}
              disabled={busy}
              onClick={() => go(at, i)}
            >
              {name}
            </button>
          </li>
        ))}
      </ol>
      <div className="ln-mid">
        <h2>
          {data.mine && at === 0 ? "For your hardest sound: " : ""}
          {twister.sound}
        </h2>
        <p className="ln-word ln-long" aria-label={twister.text}>
          {words.map((word, i) => (
            <span key={i} aria-hidden="true" className={!result?.heard ? "aim" : result.clear[i] === false ? "weak" : "lit"}>
              {word}
            </span>
          ))}
        </p>
        <p className="ln-tip" aria-live="polite">
          {tip}
        </p>
        {steps ? (
          <div className="ln-steps">
            <p>Build the hard word. Press each part, listen, and say it.</p>
            {steps.steps.map((part, i) => (
              <button key={i} type="button" onClick={() => listen("slow", part)} disabled={busy}>
                {part}
              </button>
            ))}
          </div>
        ) : null}
        {(result?.passed || misses >= GO_ON_AFTER) && doing === "ready" ? (
          <button type="button" className="ln-go" onClick={() => (last ? go((at + 1) % data.twisters.length, 0) : go(at, speed + 1))}>
            {last ? "Next tongue twister" : `Now ${SPEEDS[speed + 1].name.toLowerCase()}`}
          </button>
        ) : null}
      </div>
      <div className="ln-foot">
        {heard ? (
          <SpeakBall levelRef={levelRef} lumiRef={lumiVoice} recording={doing === "record"} busy={doing === "check"} onClick={press} />
        ) : (
          <button type="button" className="ln-go my-6" onClick={() => listen("slow")} disabled={doing === "listen"}>
            {doing === "listen" ? "Listen…" : "Hear it first"}
          </button>
        )}
        <p className="ln-do" aria-live="polite">
          {problem ||
            { listen: "Listen to Lumi", record: "Lumi is listening. Speak now", check: "Lumi is checking…", ready: heard ? (result ? "" : "Now you. Press the ball and speak") : "" }[doing]}
        </p>
        <div className="ln-again">
          {heard ? (
            <button type="button" onClick={() => listen(step.key)} disabled={busy}>
              Hear Lumi
            </button>
          ) : null}
          <button type="button" onClick={() => go((at + 1) % data.twisters.length, 0)} disabled={busy}>
            Another one
          </button>
          <Link to="/pronunciation">The lantern road</Link>
        </div>
      </div>
    </div>
  );
}
