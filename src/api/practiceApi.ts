import { client } from "./client";

export type StepKey = "review" | "sounds" | "lesson" | "skills" | "talk";

export interface DayStep {
  key: StepKey;
  /** From 0 to 1. */
  share: number;
  done: boolean;
}

export interface Practice {
  goal_minutes: number;
  talk_seconds: number;
  sounds: number;
  answers: number;
  messages: number;
  reviews: number;
  /** How many old words and mistakes belong to today. */
  reviews_today: number;
  steps: DayStep[];
  practised_today: boolean;
  streak: number;
  longest_streak: number;
  /** The last seven days in the learner's own time zone; today is the last one. */
  week: { day: string; done: boolean }[];
}

export const practiceApi = {
  get: (): Promise<Practice> => client.get("/practice").then((r) => r.data),
};
