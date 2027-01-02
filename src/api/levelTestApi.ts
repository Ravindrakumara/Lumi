import { client } from "./client";

export type ChoicePartName = "listening" | "reading";

export interface PartState {
  attempt_id: string;
  number: number;
  /** read_aloud: small children hear the question and the answers too. */
  question: { item: string; text: string; options: string[]; passage: string | null; read_aloud: boolean } | null;
  writing: { task: string; parts: string[]; about_words: number; min_words: number; text: string } | null;
  result: { level: string; correct: number; asked: number; overall: string | null; feedback: string; blank: number } | null;
  /** The whole time of this part and what is left of it; null without a clock. */
  seconds: number | null;
  seconds_left: number | null;
}

export type TimedPart = "reading" | "typing";

export interface PartClock {
  minutes: number;
  more_minutes: number;
  /** This part has begun and has no result yet. */
  open: boolean;
  /** The time ended while the learner was away: one new try. */
  again: boolean;
}

export interface Skill {
  key: "speaking" | "listening" | "reading" | "writing";
  name: string;
  /** null: not tested, never guessed. */
  level: string | null;
  day: string | null;
  /** Listening that was only heard in the talk, not tested. */
  from_talk: boolean;
  why: string[];
  /** The learner's own words. */
  said: string | null;
}

export interface Skills {
  skills: Skill[];
  weakest: Skill["key"] | null;
}

export const levelTestApi = {
  /** The level of each skill, why, and the weakest one. */
  skills: (): Promise<Skills> =>
    client.get("/level-test/skills").then((r) => r.data),

  clock: (part: TimedPart): Promise<PartClock> => client.get(`/level-test/${part}/clock`).then((r) => r.data),

  start: (part: ChoicePartName | "typing", moreTime = false): Promise<PartState> =>
    client.post(`/level-test/${part}/start`, { more_time: moreTime }).then((r) => r.data),

  /** Keeps the writing while the learner types. */
  saveText: (attemptId: string, text: string): Promise<void> =>
    client.put(`/level-test/attempts/${attemptId}/text`, { text }).then(() => undefined),

  finish: (attemptId: string, text?: string): Promise<PartState> =>
    client.post(`/level-test/attempts/${attemptId}/finish`, text === undefined ? undefined : { text }).then((r) => r.data),

  answer: (attemptId: string, item: string, choice: number): Promise<PartState> =>
    client.post(`/level-test/attempts/${attemptId}/answer`, { item, choice }).then((r) => r.data),

  audio: (attemptId: string, voice: string): Promise<Blob> =>
    client
      .get(`/level-test/attempts/${attemptId}/audio`, { params: { voice }, responseType: "blob" })
      .then((r) => r.data),
};
