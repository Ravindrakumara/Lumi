import type { Stage } from "../../hooks/useMyProfile";
import { useEffect, useRef, useState, type RefObject } from "react";
import "../assessment/scene/scene.css";
import { BANDS } from "../../constants/cefr";
import type { Road, Walker } from "./road";

/** Metres of road between two levels in road.js. */
const GAP = 84;

export interface Lanterns {
  /** The lanterns that burn, 0-6. */
  lit: number[];
  /** The lantern the learner stands at, or -1 before the start. */
  at: number;
  /** All seven are lit, and the sun rises. */
  morning: boolean;
  /** The next road starts again at the first lantern. */
  road: number;
}

/** A success that the picture celebrates once the learner stands still. */
export interface Cheer {
  key: string;
}

interface RoadSceneProps {
  /** 0 = A1 ... 5 = C2. */
  level: number;
  /** How far the learner is towards the next level, 0-1. */
  part: number;
  walker: Walker | null;
  /** The learner walks as somebody near their own age. */
  stage: Stage;
  time: number;
  talking: boolean;
  /** Show the whole road from above. */
  wholeRoad: boolean;
  /** The lessons page shows the learner in a strip at its top. */
  strip: boolean;
  /** The pronunciation page walks past seven lanterns at night. */
  lanterns: Lanterns | null;
  /** Another page covers the picture, so nothing needs to be drawn. */
  covered: boolean;
  /** Live 0-1 loudness of the learner's voice. */
  voiceRef: RefObject<number>;
  /** False where the page itself shows all levels. */
  signs?: boolean;
  /** The level where the learner was last seen, when they have reached a higher one since. */
  from?: number;
  /** Runs when the walk to a higher level starts, and when it ends. */
  onClimb?: (arrived: boolean) => void;
  cheer?: Cheer | null;
  /** Runs when the flowers start to fall. */
  onCheer?: () => void;
}

/** The road behind the learner's home. It is only a picture: without 3D, the
 * still picture behind it stays and every page works the same. */
export default function RoadScene({
  level,
  part,
  walker,
  stage,
  time,
  talking,
  wholeRoad,
  strip,
  lanterns,
  covered,
  voiceRef,
  signs = true,
  from,
  onClimb,
  cheer = null,
  onCheer,
}: RoadSceneProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [road, setRoad] = useState<Road | null>(null);
  // The 3D world is big, so it is only loaded once there is room to see it.
  const [wanted, setWanted] = useState(!covered);
  if (!covered && !wanted) setWanted(true);
  const [no3D, setNo3D] = useState(false);
  const start = useRef({ level, part, time });
  const stood = useRef({ level, part, time });
  const tell = useRef({ onClimb, onCheer });
  useEffect(() => {
    // Begin at the old level, so the learner walks up to the new one.
    if (!road) start.current = stood.current = from !== undefined && from < level ? { level: from, part: 0.8, time } : { level, part, time };
    tell.current = { onClimb, onCheer };
  });

  useEffect(() => {
    if (!wanted) return;
    let closed = false;
    let made: Road | null = null;
    // The signs are painted with this lettering, but never wait for it long.
    const lettering = Promise.race([
      document.fonts.load("800 60px 'Baloo 2'"),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]).catch(() => undefined);
    Promise.all([import("./road"), lettering])
      .then(([{ createWorld }]) => {
        if (closed || !boxRef.current) return;
        made = createWorld(boxRef.current, { level: () => voiceRef.current ?? 0 });
        made.sky(start.current.time);
        made.begin(start.current.level, start.current.part);
        made.mark(start.current.level, start.current.part);
        setRoad(made);
      })
      .catch(() => !closed && setNo3D(true));
    return () => {
      closed = true;
      made?.dispose();
    };
  }, [voiceRef, wanted]);

  const withLanterns = lanterns !== null;
  // One learner walks past the lanterns, also when they never chose who.
  const who = walker ?? (withLanterns ? "girl" : null);
  const sky = !lanterns ? time : lanterns.morning ? 0 : 4;
  useEffect(() => road?.pick(who, stage), [road, who, stage]);
  useEffect(() => road?.sky(sky), [road, sky]);
  useEffect(() => road?.talk(talking), [road, talking]);
  useEffect(() => road?.look(wholeRoad), [road, wholeRoad]);
  useEffect(() => road?.strip(strip), [road, strip]);
  useEffect(() => road?.signs(signs), [road, signs]);
  useEffect(() => road?.pause(covered), [road, covered]);

  const roadNumber = lanterns?.road;
  const morning = Boolean(lanterns?.morning);
  const latest = useRef({ level, part, time, lanterns });
  useEffect(() => {
    latest.current = { level, part, time, lanterns };
  });
  useEffect(() => {
    if (!road || !withLanterns) return;
    const { lit = [], at = -1 } = latest.current.lanterns ?? {};
    const first = [0, 1, 2, 3, 4, 5, 6].find((k) => !lit.includes(k)) ?? 0;
    road.lanterns(level, at < 0 ? first : at);
    return () => {
      const back = (stood.current = latest.current);
      road.leave();
      road.begin(back.level, back.part);
      road.mark(back.level, back.part);
    };
  }, [road, withLanterns, level, roadNumber]);
  useEffect(() => {
    if (!road || !lanterns) return;
    road.light(lanterns.lit, lanterns.at);
    if (lanterns.at >= 0) road.walkTo(lanterns.at);
  }, [road, lanterns]);
  useEffect(() => {
    if (morning) road?.cheer(BANDS[latest.current.level], true);
  }, [road, morning]);

  // A finished lesson or a new level moves the learner forward, once they can see it.
  const hidden = covered || strip || withLanterns;
  useEffect(() => {
    if (!road || hidden) return;
    const before = stood.current;
    if (before.level === level && before.part === part) return;
    if (level > before.level)
      return road.whenFree(() => {
        stood.current = { level, part, time };
        tell.current.onClimb?.(false);
        const arrive = () => {
          road.mark(level, part);
          road.cheer(BANDS[level], true);
          tell.current.onClimb?.(true);
        };
        road.goTo(level, arrive, part);
      });
    stood.current = { level, part, time };
    road.mark(level, part);
    if (before.level !== level) road.begin(level, part);
    else if (part > before.part) {
      road.cheer(BANDS[level], true);
      road.walkOn((part - before.part) * GAP);
    }
  }, [road, hidden, level, part, time]);

  const cheerKey = cheer?.key;
  useEffect(() => {
    if (!cheerKey || hidden) return;
    // Without the 3D picture the learner still gets the kind words.
    if (no3D) return tell.current.onCheer?.();
    return road?.whenFree(() => {
      road.cheer(BANDS[latest.current.level], true);
      tell.current.onCheer?.();
    });
  }, [road, no3D, hidden, cheerKey]);

  return <div ref={boxRef} className="hm-scene" aria-hidden="true" />;
}
