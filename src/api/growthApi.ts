import { client } from "./client";

export interface Growth {
  /** Why the plan does not have it. Then there are no numbers. */
  closed: string | null;
  empty: boolean;
  weeks: { from: string; to: string; days: boolean[]; messages: number; answers: number; sounds: number }[];
  skills: { key: string; name: string; tests: { day: string; level: string }[] }[];
  levels: string[];
  sounds: {
    tries: number;
    /** The usual score in the first and in the last four weeks. Null: too few recordings. */
    scores: [number | null, number | null];
    /** How often it went wrong in ten recordings. */
    hard: { sound: string; before: number | null; now: number | null }[];
  };
}

export const growthApi = { read: (): Promise<Growth> => client.get("/growth").then((r) => r.data) };
