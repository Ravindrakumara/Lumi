import type { Stage } from "../../../hooks/useMyProfile";
import { useEffect, useRef, type RefObject } from "react";
import "./scene.css";
import type { Direction, Walker, World } from "./world";

/** Something to be happy about. A new object means a new cheer. */
export interface Joy {
  level: string;
  /** The top of the mountain: the whole test is done. */
  big: boolean;
}

interface LevelSceneProps {
  walker: Walker | null;
  /** The learner walks as somebody near their own age. */
  stage: Stage;
  /** 0 Talk, 1 Listen and read, 2 Write, 3 the top. */
  stop: number;
  /** The learner is in the spoken interview: bring the walker close. */
  talking: boolean;
  /** Live 0-1 loudness of the learner's voice. */
  levelRef: RefObject<number>;
  joy: Joy | null;
  onReady: () => void;
  /** The walker has reached this stop, so its part may open. */
  onArrive: (stop: number) => void;
}

const ARROWS: { direction: Direction; label: string; sign: string }[] = [
  { direction: "up", label: "Walk forward", sign: "▲" },
  { direction: "left", label: "Walk left", sign: "◀" },
  { direction: "down", label: "Walk back", sign: "▼" },
  { direction: "right", label: "Walk right", sign: "▶" },
];

/** The mountain behind the test. It is only a picture: when 3D cannot run,
 * every part still opens straight away and the test works without it. */
export default function LevelScene({ walker, stage, stop, talking, levelRef, joy, onReady, onArrive }: LevelSceneProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World | null>(null);
  // The world loads later than the page, so it reads the newest values from here.
  const now = useRef({ walker, stage, stop, talking, onReady, onArrive });
  useEffect(() => {
    now.current = { walker, stage, stop, talking, onReady, onArrive };
  });

  useEffect(() => {
    let closed = false;
    const withoutScene = () => {
      if (closed) return;
      now.current.onReady();
      now.current.onArrive(now.current.stop);
    };
    // Loaded only on this page: the 3D code is far too big for the main bundle.
    import("./world")
      .then(({ createWorld }) => {
        if (closed || !boxRef.current) return;
        const world = createWorld(boxRef.current, { level: () => levelRef.current ?? 0 });
        worldRef.current = world;
        const target = now.current.stop;
        world.pick(now.current.walker, now.current.stage);
        world.talk(now.current.talking);
        world.onReady(() => now.current.onReady());
        world.goTo(target, () => now.current.onArrive(target));
      })
      .catch(withoutScene);
    return () => {
      closed = true;
      worldRef.current?.dispose();
      worldRef.current = null;
    };
  }, [levelRef]);

  useEffect(() => worldRef.current?.pick(walker, stage), [walker, stage]);
  useEffect(() => worldRef.current?.talk(talking), [talking]);
  useEffect(() => {
    if (joy) worldRef.current?.cheer(joy.level, joy.big);
  }, [joy]);
  useEffect(() => {
    if (worldRef.current) worldRef.current.goTo(stop, () => now.current.onArrive(stop));
    else if (stop > 0) now.current.onArrive(stop);
  }, [stop]);

  return (
    <>
      <div ref={boxRef} className="lt-scene" aria-hidden="true" />
      {walker ? (
        <>
          <p className="lt-keys">Press ↑ ↓ ← → to walk</p>
          <div className="lt-pad" role="group" aria-label="Move your walker">
            {ARROWS.map(({ direction, label, sign }) => {
              const release = () => worldRef.current?.hold(direction, false);
              return (
                <button
                  key={direction}
                  type="button"
                  aria-label={label}
                  className={`lt-${direction}`}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    worldRef.current?.hold(direction, true);
                  }}
                  onPointerUp={release}
                  onPointerCancel={release}
                  onLostPointerCapture={release}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {sign}
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </>
  );
}
