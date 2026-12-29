import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

interface Stop {
  title: string;
  text: string;
  /** What the light falls on. Without it, the whole picture stays bright. */
  shows?: string;
}

const STOPS: Stop[] = [
  { title: "This is your road", text: "It goes up the mountain, from A1 to C2. Every lesson takes you a few steps higher." },
  { title: "Press here every day", text: "Lumi opens each small step for you. You never have to choose what to do.", shows: ".hm-start, .hm-day .hm-go" },
  { title: "Talk to Lumi", text: "Press the ball at any time and speak English. Lumi listens and helps you.", shows: ".hm-ball" },
  {
    title: "Lessons and Words",
    text: "All your lessons are here. The new words you learn are kept for you.",
    shows: '.hm-menu a[href="/lessons"], .hm-menu a[href="/vocabulary"]',
  },
  { title: "See how far you are", text: "Progress shows your level, your skills and what you have won.", shows: '.hm-menu a[href="/progress"]' },
];

const ROOM = 16; // between the light, the card and the edge

interface Place {
  light?: CSSProperties;
  card: CSSProperties;
}

/** The smallest box around everything this stop shows, and a free place for the card beside it. */
function placeFor(shows: string | undefined, card: HTMLElement | null): Place {
  const boxes = shows ? [...document.querySelectorAll(shows)].map((e) => e.getBoundingClientRect()).filter((b) => b.width) : [];
  const { innerWidth: w, innerHeight: h } = window;
  const cw = card?.offsetWidth ?? 340;
  const ch = card?.offsetHeight ?? 220;
  // Under the road: beside the panels on a wide screen, over them on a phone.
  if (!boxes.length) return { card: { left: w > 860 ? 132 : (w - cw) / 2, top: Math.max(ROOM, h - ch - (w > 860 ? 40 : 90)) } };
  const left = Math.min(...boxes.map((b) => b.left)) - 8;
  const top = Math.min(...boxes.map((b) => b.top)) - 8;
  const right = Math.max(...boxes.map((b) => b.right)) + 8;
  const bottom = Math.max(...boxes.map((b) => b.bottom)) + 8;
  const inside = (at: number, size: number, all: number) => Math.max(ROOM, Math.min(at, all - size - ROOM));
  const beside = left < 40 && right + ROOM + cw < w - ROOM;
  const y = beside ? (top + bottom - ch) / 2 : top - ch - ROOM > ROOM ? top - ch - ROOM : bottom + ROOM;
  return {
    light: { left, top, width: right - left, height: bottom - top },
    card: { left: inside(beside ? right + ROOM : (left + right - cw) / 2, cw, w), top: inside(y, ch, h) },
  };
}

/** Five small cards that show a new learner where everything is. */
export default function AppTour({ onClose }: { onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [place, setPlace] = useState<Place>({ card: { opacity: 0 } });
  const card = useRef<HTMLDivElement>(null);
  const forward = useRef<HTMLButtonElement>(null);
  const stop = STOPS[at];
  const last = at === STOPS.length - 1;

  // The page can still be loading or scrolling, so the light follows its target.
  useLayoutEffect(() => {
    if (stop.shows) document.querySelector(stop.shows)?.scrollIntoView({ block: "center" });
    forward.current?.focus({ preventScroll: true });
    let was = "";
    const follow = () => {
      const now = placeFor(stop.shows, card.current);
      if (was !== (was = JSON.stringify(now))) setPlace(now);
    };
    follow();
    const timer = setInterval(follow, 120);
    return () => clearInterval(timer);
  }, [stop]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  /** Tab stays inside the card while the page behind it is closed. */
  function keepInside(e: React.KeyboardEvent) {
    if (e.key !== "Tab") return;
    const buttons = [...card.current!.querySelectorAll("button")];
    const end = e.shiftKey ? buttons[0] : buttons.at(-1);
    if (document.activeElement !== end) return;
    e.preventDefault();
    (e.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
  }

  return (
    <div className="hm-tour" onKeyDown={keepInside}>
      {place.light ? <div className="hm-tour-light" style={place.light} /> : null}
      <div ref={card} className="hm-tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" style={place.card}>
        <h2 id="tour-title">{stop.title}</h2>
        <p id="tour-text">{stop.text}</p>
        <div className="hm-tour-dots" role="img" aria-label={`Card ${at + 1} of ${STOPS.length}`}>
          {STOPS.map((s, i) => (
            <i key={s.title} className={i === at ? "now" : ""} />
          ))}
        </div>
        <div className="hm-tour-buttons">
          {last ? null : (
            <button type="button" className="hm-line" onClick={onClose}>
              Skip
            </button>
          )}
          {at ? (
            <button type="button" className="hm-line" onClick={() => setAt(at - 1)}>
              Back
            </button>
          ) : null}
          <button ref={forward} type="button" className="hm-go" onClick={() => (last ? onClose() : setAt(at + 1))}>
            {last ? "Let's start" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
