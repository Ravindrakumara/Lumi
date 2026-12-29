import { client } from "./client";

export interface Practice {
  goal_minutes: number;
  talk_seconds: number;
  practised_today: boolean;
  streak: number;
  longest_streak: number;
  /** The last seven days in the learner's own time zone; today is the last one. */
  week: { day: string; done: boolean }[];
}

export const practiceApi = {
  get: (): Promise<Practice> => client.get("/practice").then((r) => r.data),
};
