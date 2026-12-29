import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { LANTERNS as NAMES, lanternsApi, type LanternItem, type LanternRoad, type Spoken } from "../../api/lanternsApi";
import Spinner from "../../components/atoms/Spinner";
import { useAudioRecorder } from "../../hooks/useAudioRecorder";
import type { LearnerOutlet } from "../home/HomePage";
import SpeakBall from "./SpeakBall";
import "./lanterns.css";
import { usedUp } from "../../utils/plans";

const [CHECK, STRONG_PART, STRONG_WORDS, JOINED] = [1, 4, 5, 6];
const LONGEST_MS = 15_000;

type Doing = "ready" | "listen" | "record" | "check";

function stillToGo(lit: number) {
  return lit === 6 ? "One more, and the sun comes up!" : `${7 - lit} more until the morning.`;
}

function answer(item: LanternItem, { heard, passed, lit, clear, score }: Spoken) {
  const weak = item.pieces.filter((_, i) => !clear[i]).map((p) => `"${p.text.replace(/[.,?!]/g, "")}"`);
  const names = weak.slice(0, 2).join(" and ");
  if (!heard) return "Lumi did not hear these words. Listen again, then speak a little louder.";
  if (!passed) {
    if (lit) return `You worked hard, so this lantern is yours. We will practise ${names || "it"} again another day.`;
    return `So close! Only ${names || "one sound"} was not clear. ${item.tip}`;
  }
  if (!item.scored) return "Lumi understood you. This part is only for practice, so it has no score yet.";
  const clearly = `${score}% clear.`;
  if (item.part === CHECK) return weak.length ? `Good reading! ${clearly} Let's help ${names} next.` : `Wonderful reading! ${clearly}`;
  return weak.length ? `Yes! ${clearly} Say ${names} a little more clearly next time.` : `Yes! ${clearly}`;
}

/** Pronunciation practice: seven lanterns on the 3D road, and each one lights
 * up when the learner has said its words. */
export default function LanternPage() {
  const { setLanterns } = useOutletContext<LearnerOutlet>();
  const queryClient = useQueryClient();
  const { data: road, isError, refetch } = useQuery({
    queryKey: ["lanterns"],
    queryFn: lanternsApi.road,
    // The road only changes when the learner speaks, and then the answer brings it.
    staleTime: Infinity,
    gcTime: 0,
  });
  const [at, setAt] = useState(-1);
  const [doing, setDoing] = useState<Doing>("ready");
  const [now, setNow] = useState(-1);
  const [result, setResult] = useState<Spoken | null>(null);
  const [problem, setProblem] = useState("");
  const [morning, setMorning] = useState(false);
  const [mine, setMine] = useState("");
  const player = useRef<{ stop: () => void } | null>(null);
  const lumiVoice = useRef(0);
  const item = at < 0 ? undefined : road?.items[at];
  // An answer that arrives after the learner has walked on is not shown.
  const here = useRef("");
  here.current = item?.id ?? "";

  const finish = useRef(() => {});
  const wanted = useRef(false);
  const { start, stop, levelRef } = useAudioRecorder({
    onError: () => setProblem("Lumi cannot hear you. Please allow the microphone, then press the ball."),
    onSilence: () => finish.current(),
    silenceMs: 1300,
  });

  const litParts = road?.lit;
  const roadNumber = road?.road;
  useEffect(() => {
    if (!litParts || !roadNumber) return;
    setLanterns({ lit: litParts.map((part) => part - 1), at: morning ? -1 : at, morning, road: roadNumber });
  }, [litParts, roadNumber, at, morning, setLanterns]);
  useEffect(() => () => setLanterns(null), [setLanterns]);

  const quiet = useCallback(() => {
    player.current?.stop();
    player.current = null;
    lumiVoice.current = 0;
    setNow(-1);
  }, []);
  useEffect(() => quiet, [quiet]);
  useEffect(() => () => (mine ? URL.revokeObjectURL(mine) : undefined), [mine]);

  /** Plays a sound; `follow` runs on every picture with the seconds played. */
  const play = useCallback(
    (url: string, rate: number, follow: (seconds: number) => void) =>
      new Promise<void>((done, fail) => {
        const audio = new Audio(url);
        let frame = 0;
        const end = () => {
          cancelAnimationFrame(frame);
          audio.pause();
          done();
        };
        const run = () => {
          follow(audio.currentTime);
          frame = requestAnimationFrame(run);
        };
        player.current = { stop: end };
        audio.playbackRate = rate;
        audio.onended = end;
        audio.onerror = () => fail(new Error("sound"));
        audio.play().then(run, fail);
      }),
    []
  );

  async function listen(to: LanternItem, rate = 1) {
    quiet();
    setProblem("");
    setDoing("listen");
    try {
      const { audio, from, to: until } = await queryClient.fetchQuery({
        queryKey: ["lantern-sound", to.id],
        queryFn: () => lanternsApi.sound(to.id),
        staleTime: Infinity,
      });
      if (here.current !== to.id) return;
      const lengths = to.pieces.map((p) => p.text.length + 1);
      const whole = lengths.reduce((a, b) => a + b, 0);
      await play(`data:audio/mpeg;base64,${audio}`, rate, (seconds) => {
        const done = ((seconds - from) / (until - from)) * whole;
        let passed = 0;
        setNow(done < 0 || done > whole ? -1 : lengths.findIndex((length) => (passed += length) > done));
        lumiVoice.current = done < 0 || done > whole ? 0 : 0.7;
      });
    } catch {
      if (here.current === to.id) setProblem("The sound did not play. You can still read it and speak.");
    }
    if (here.current !== to.id) return;
    lumiVoice.current = 0;
    setNow(-1);
    setDoing((was) => (was === "listen" ? "ready" : was));
  }

  function walk(next: number) {
    wanted.current = false;
    if (doing === "record") void stop();
    setAt(next);
    setResult(null);
    setMine("");
    here.current = road?.items[next].id ?? "";
    if (road) void listen(road.items[next]);
  }

  finish.current = async () => {
    if (!item || doing !== "record") return;
    wanted.current = false;
    setDoing("check");
    const recording = await stop();
    if (here.current !== item.id) return;
    if (!recording) return setDoing("ready");
    setMine(URL.createObjectURL(recording.blob));
    try {
      const spoken = await lanternsApi.speak(item.id, recording.blob);
      // Keeps the lantern's own words on the screen until the learner walks on.
      queryClient.setQueryData<LanternRoad>(["lanterns"], spoken.road);
      queryClient.invalidateQueries({ queryKey: ["practice"] });
      if (here.current !== item.id) return;
      setResult(spoken);
    } catch (error) {
      if (here.current === item.id) setProblem(usedUp(error) ?? "Lumi could not check this. Please press the ball and try again.");
    }
    if (here.current === item.id) setDoing("ready");
  };

  async function press() {
    if (doing === "record") return finish.current();
    quiet();
    setProblem("");
    setResult(null);
    setDoing("record");
    wanted.current = true;
    await start();
    // The learner changed their mind while the browser asked for the microphone.
    if (!wanted.current) void stop();
  }
  // A microphone that is not allowed, or a very long recording, ends by itself.
  useEffect(() => {
    if (doing !== "record") return;
    if (problem) return setDoing("ready");
    const timer = setTimeout(() => finish.current(), LONGEST_MS);
    return () => clearTimeout(timer);
  }, [doing, problem]);

  async function hearMyself() {
    quiet();
    setDoing("ready");
    await play(mine, 1, () => {}).catch(() => setProblem("Your recording did not play."));
  }

  const sparks = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        "--x": `${Math.cos(i * 0.262) * (150 + ((i * 53) % 190))}px`,
        "--y": `${Math.sin(i * 0.262) * (110 + ((i * 53) % 150))}px`,
        animationDuration: `${900 + ((i * 71) % 700)}ms`,
      })) as React.CSSProperties[],
    []
  );

  if (!road) {
    return (
      <div className="ln">
        {isError ? (
          <div className="ln-mid">
            <h1>The road did not open</h1>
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

  const lit = road.lit.length;
  const unlit = road.items.findIndex(({ part }) => !road.lit.includes(part));
  const after = [1, 2, 3, 4, 5, 6].map((n) => (at + n) % 7).find((k) => !road.lit.includes(k + 1));

  if (morning || !item) {
    return (
      <div className="ln">
        <Row road={road} at={-1} onPick={morning ? undefined : walk} />
        <div className="ln-mid">
          <h1>{morning ? "Good morning!" : lit ? "Your road is waiting" : "Light the road with your voice"}</h1>
          <p className="ln-tip">
            {morning
              ? "You lit all seven lanterns with your own voice. A new road has new words for you."
              : lit
                ? `You lit ${lit} ${lit === 1 ? "lantern" : "lanterns"}. ${stillToGo(lit)}`
                : "Seven lanterns. Speak, and each one lights up. When all seven are lit, the sun comes up."}
          </p>
          {morning ? (
            <button
              type="button"
              className="ln-go"
              onClick={async () => {
                await refetch();
                setAt(-1);
                setMorning(false);
              }}
            >
              Walk the next road
            </button>
          ) : (
            <button type="button" className="ln-go" onClick={() => walk(Math.max(0, unlit))}>
              {lit ? "Carry on" : "Start"}
            </button>
          )}
          <Link to="/twisters" className="ln-other">
            Or play with tongue twisters
          </Link>
        </div>
      </div>
    );
  }

  const size =
    item.part === STRONG_PART ? "ln-parts" : item.text.length > 34 ? "ln-long" : item.text.includes(" ") ? "ln-line" : "";
  const status =
    problem ||
    {
      listen: "Listen to Lumi",
      record: "Lumi is listening. Speak now",
      check: "Lumi is checking…",
      ready: result?.lit
        ? lit === 7
          ? "You lit every lantern!"
          : `You lit a lantern! ${stillToGo(lit)}`
        : result
          ? "Press the ball and try again"
          : "Now you. Press the ball and speak",
    }[doing];

  return (
    <div className="ln">
      <Row road={road} at={at} onPick={doing === "check" ? undefined : walk} />
      <div className="ln-mid">
        <h2>{NAMES[at]}</h2>
        <p className={`ln-word ${size}`} aria-label={item.text}>
          {item.pieces.map((piece, i) => {
            const strong = item.part === STRONG_PART || item.part === STRONG_WORDS;
            const state = now === i ? "now" : !result?.heard ? "" : result.clear[i] ? "lit" : "weak";
            return (
              <span
                key={i}
                aria-hidden="true"
                className={`${state} ${strong ? (piece.mark ? "big" : "small") : piece.mark ? "aim" : ""}`}
                style={piece.height ? { translate: `0 ${piece.height}em` } : undefined}
              >
                {piece.text}
                {item.part === JOINED && i < item.pieces.length - 1 ? <i>‿</i> : null}
              </span>
            );
          })}
          {result?.lit ? sparks.map((style, i) => <b key={i} className="ln-spark" style={style} aria-hidden="true" />) : null}
        </p>
        <p className="ln-tip" aria-live="polite">
          {result ? answer(item, result) : item.tip}
        </p>
        {result?.lit && doing === "ready" ? (
          <button type="button" className="ln-go" onClick={() => (after === undefined ? setMorning(true) : walk(after))}>
            {after === undefined ? "See the morning" : "Walk to the next lantern"}
          </button>
        ) : null}
      </div>
      <div className="ln-foot">
        <SpeakBall
          levelRef={levelRef}
          lumiRef={lumiVoice}
          recording={doing === "record"}
          busy={doing === "check"}
          onClick={press}
        />
        <p className="ln-do" aria-live="polite">
          {status}
        </p>
        <div className="ln-again">
          <button type="button" onClick={() => listen(item)} disabled={doing === "record" || doing === "check"}>
            Hear Lumi
          </button>
          <button type="button" onClick={() => listen(item, 0.6)} disabled={doing === "record" || doing === "check"}>
            Slowly
          </button>
          {mine ? (
            <button type="button" onClick={hearMyself} disabled={doing === "record" || doing === "check"}>
              Hear yourself
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Row({ road, at, onPick }: { road: LanternRoad; at: number; onPick?: (k: number) => void }) {
  return (
    <ol className="ln-row" aria-label={`Seven lanterns, ${road.lit.length} lit`}>
      {road.items.map(({ part }, k) => (
        <li key={part}>
          <button
            type="button"
            className={road.lit.includes(part) ? "lit" : ""}
            aria-current={k === at ? "step" : undefined}
            aria-label={`${NAMES[k]}${road.lit.includes(part) ? ", lit" : ""}`}
            title={NAMES[k]}
            disabled={!onPick}
            onClick={() => onPick?.(k)}
          >
            <svg viewBox="0 0 28 40" aria-hidden="true">
              <path className="glass" d="M6 10h16l-3 19H9z" />
              <path className="iron" d="M3 10 14 2l11 8zM8 29h12v4H8zM13 33h2v7h-2z" />
            </svg>
          </button>
        </li>
      ))}
    </ol>
  );
}
