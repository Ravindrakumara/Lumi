import type { Stage } from "../../../hooks/useMyProfile";

export type Walker = "boy" | "girl";
export type Direction = "up" | "down" | "left" | "right";

export interface World {
  /** Who walks for the learner. null shows both, side by side. */
  pick(walker: Walker | null, stage: Stage): void;
  /** Runs once the walkers on the screen are loaded (or have failed to load). */
  onReady(run: () => void): void;
  /** Walk to a stop: 0 Talk, 1 Listen and read, 2 Write, 3 the top. */
  goTo(stop: number, arrived: () => void): void;
  /** Bring the walker close and facing the learner while they talk. */
  talk(on: boolean): void;
  /** A happy moment. A higher level is a bigger one; `big` adds a shower of flowers. */
  cheer(level: string, big: boolean): void;
  /** Press or release an on-screen arrow. */
  hold(direction: Direction, pressed: boolean): void;
  dispose(): void;
}

/** Throws when the browser has no WebGL. `level` is the live 0-1 loudness. */
export function createWorld(box: HTMLElement, options?: { level?: () => number }): World;
