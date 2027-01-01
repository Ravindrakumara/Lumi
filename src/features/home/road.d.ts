import type { Stage } from "../../hooks/useMyProfile";

export type Walker = "boy" | "girl";

export interface Road {
  /** Who walks for the learner. null shows both, side by side. */
  pick(walker: Walker | null, stage: Stage): void;
  /** Runs once the walkers on the screen are loaded (or have failed to load). */
  onReady(run: () => void): void;
  /** Begin with the name on the screen, then walk up to this level (0 = A1 ... 5 = C2).
   * `part` is how far the learner already is towards the next one, 0-1. */
  begin(level: number, part?: number): void;
  /** Stand up and walk all the way to a higher level; `arrived` runs when the learner is there. */
  goTo(level: number, arrived: () => void, part?: number): void;
  /** Run this once the learner has stopped walking and celebrating. Returns a way to cancel it. */
  whenFree(run: () => void): () => void;
  /** Show the round level signs while the learner stands on the road. From above they always show. */
  signs(on: boolean): void;
  /** Paint the road, the signs and "You are here" for this place. */
  mark(level: number, part: number): void;
  /** Stand up, walk on, and sit down again this many metres further along the road. */
  walkOn(metres: number): void;
  /** Bring the walker close and facing the learner while they talk. */
  talk(on: boolean): void;
  /** Show the learner in a strip at the top, for the lessons page. */
  strip(on: boolean): void;
  /** Lift the camera, so the whole road is in the picture. */
  look(on: boolean): void;
  /** 0 morning, 1 day, 2 afternoon, 3 sunset, 4 night. */
  sky(time: number): void;
  /** Stop drawing while another page covers the picture. */
  pause(on: boolean): void;
  /** A happy moment. A higher level is a bigger one; `big` adds a shower of flowers. */
  cheer(level: string, big: boolean): void;
  /** Seven lanterns beside the road of this level (0 = A1 ... 5 = C2). The learner stands at lantern `at` (0-6). */
  lanterns(level: number, at: number): void;
  /** Which lanterns burn, and which one waits for the learner (-1 for none). */
  light(lit: number[], next: number): void;
  walkTo(lantern: number): void;
  /** Take the lanterns away; follow it with begin(). */
  leave(): void;
  dispose(): void;
}

/** Throws when the browser has no WebGL. `level` is the live 0-1 loudness. */
export function createWorld(box: HTMLElement, options?: { level?: () => number }): Road;
