import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type RefObject } from "react";
import { firstTalkApi, type FirstAnswer } from "../../api/firstTalkApi";
import { speechApi } from "../../api/speechApi";
import { useAudioRecorder } from "../../hooks/useAudioRecorder";
import { useVoicePlayback } from "../../hooks/useVoicePlayback";
import { usedUp } from "../../utils/plans";
import SpeakBall from "../pronunciation/SpeakBall";

const LONGEST_MS = 20_000;
const SILENCE_MS = 2500;

type Doing = "ready" | "record" | "check";

/** Two easy questions, so a new learner has spoken English with Lumi before
 * any test. `voiceRef` moves the walker's mouth in the picture. */
export default function FirstTalk({ voiceRef, onDone }: { voiceRef: RefObject<number>; onDone: (spoke: boolean) => void }) {
  const { data: questions, isError } = useQuery({
    queryKey: ["first-talk"],
    queryFn: firstTalkApi.questions,
    staleTime: Infinity,
  });
  const [at, setAt] = useState(0);
  const [doing, setDoing] = useState<Doing>("ready");
  const [said, setSaid] = useState("");
  const [answer, setAnswer] = useState<FirstAnswer | null>(null);
  const [problem, setProblem] = useState("");
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const open = useRef(true);
  const finish = useRef(() => {});
  const wanted = useRef(false);

  const { speak, stop: hush, levelRef: lumiRef } = useVoicePlayback();
  const { start, stop, levelRef, isSupported } = useAudioRecorder({
    onError: () => {
      setProblem("The microphone did not open. You can type your answer.");
      setTyping(true);
      setDoing("ready");
    },
    onSilence: () => finish.current(),
    silenceMs: SILENCE_MS,
  });
  const question = questions?.[at];
  const passed = Boolean(answer && !answer.again);

  // Lumi asks aloud. The learner has already pressed a button, so sound may play.
  const asked = useRef("");
  useEffect(() => {
    if (!question || asked.current === question.key) return;
    asked.current = question.key;
    void speak(question.ask);
  }, [question, speak]);

  useEffect(() => {
    open.current = true;
    let frame = requestAnimationFrame(function copy() {
      voiceRef.current = levelRef.current;
      frame = requestAnimationFrame(copy);
    });
    return () => {
      open.current = false;
      cancelAnimationFrame(frame);
      voiceRef.current = 0;
    };
  }, [voiceRef, levelRef]);

  async function check(text: string) {
    if (!question || !text.trim()) return;
    hush();
    setProblem("");
    setAnswer(null);
    setSaid(text.trim());
    setDoing("check");
    try {
      const got = await firstTalkApi.answer(question.key, text.trim());
      if (!open.current) return;
      setAnswer(got);
      setDraft("");
      void speak(got.tip ? `${got.reply} One small tip. ${got.tip}` : got.reply);
    } catch (error) {
      if (open.current) setProblem(usedUp(error) ?? "Lumi could not answer. Please try again, or go on.");
    }
    if (open.current) setDoing("ready");
  }

  finish.current = async () => {
    if (doing !== "record") return;
    wanted.current = false;
    setDoing("check");
    const recording = await stop();
    if (!open.current) return;
    if (!recording) return setDoing("ready");
    let text = "";
    try {
      text = await speechApi.transcribe(recording.blob, recording.mimeType);
    } catch (error) {
      if (!open.current) return;
      setDoing("ready");
      return setProblem(usedUp(error) ?? "Lumi could not hear that. Please try again, or type.");
    }
    if (!open.current) return;
    if (text.trim()) return check(text);
    setDoing("ready");
    setProblem("Lumi did not hear any words. Press the ball and try again.");
  };

  async function press() {
    if (doing === "record") return finish.current();
    hush();
    setProblem("");
    setAnswer(null);
    setSaid("");
    setDoing("record");
    wanted.current = true;
    await start();
    if (!wanted.current) void stop(); // changed their mind while the browser asked
  }

  useEffect(() => {
    if (doing !== "record") return;
    const timer = setTimeout(() => finish.current(), LONGEST_MS);
    return () => clearTimeout(timer);
  }, [doing]);

  function goOn() {
    hush();
    if (!questions || at + 1 >= questions.length) return onDone(true);
    setAt(at + 1);
    setAnswer(null);
    setSaid("");
    setProblem("");
  }

  if (!question) {
    return (
      <>
        <p>{isError ? "Lumi could not start the talk. You can go on." : "Lumi is coming…"}</p>
        {isError ? (
          <button type="button" className="hm-go" onClick={() => onDone(false)}>
            Go on
          </button>
        ) : null}
      </>
    );
  }

  return (
    <>
      <h1>{question.ask}</h1>
      {said ? (
        <p>
          You said: <b>“{said}”</b>
        </p>
      ) : (
        <p>
          For example: “{question.help}”
        </p>
      )}
      <div aria-live="polite">
        {answer ? (
          <>
            <p className="wl-reply">{answer.reply}</p>
            {answer.tip ? (
              <p className="wl-tip">
                One small tip: <b>{answer.tip}</b>
              </p>
            ) : null}
          </>
        ) : null}
        {problem ? <p role="alert">{problem}</p> : null}
      </div>

      {passed ? (
        <button type="button" className="hm-go" onClick={goOn}>
          Go on
        </button>
      ) : typing || !isSupported ? (
        <form
          className="wl-type"
          onSubmit={(e) => {
            e.preventDefault();
            void check(draft);
          }}
        >
          <input
            id="first-talk-answer"
            aria-label="Your answer"
            autoComplete="off"
            maxLength={500}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type your answer"
          />
          <button type="submit" className="hm-go" disabled={!draft.trim() || doing === "check"}>
            {doing === "check" ? "Reading…" : "Send"}
          </button>
        </form>
      ) : (
        <div className="wl-ball">
          <SpeakBall levelRef={levelRef} lumiRef={lumiRef} recording={doing === "record"} busy={doing === "check"} onClick={press} />
          <p role="status">
            {doing === "record" ? "Lumi is listening. Speak now" : doing === "check" ? "One moment…" : "Press the ball and speak"}
          </p>
        </div>
      )}
      <div className="wl-links">
        {passed ? (
          <button type="button" className="hm-line" onClick={() => { setAnswer(null); setSaid(""); }}>
            Say it again
          </button>
        ) : isSupported ? (
          <button type="button" className="hm-line" disabled={doing !== "ready"} onClick={() => setTyping(!typing)}>
            {typing ? "Speak" : "Type"}
          </button>
        ) : null}
        {passed ? null : (
          <button type="button" className="hm-line" disabled={doing === "check"} onClick={() => { void stop(); hush(); onDone(false); }}>
            Skip the talk
          </button>
        )}
      </div>
    </>
  );
}
