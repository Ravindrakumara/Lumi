import type { TuneKey } from "../features/music/tunes";
import { client } from "./client";

export type DayPart = "morning" | "noon" | "evening" | "night";

export interface Music extends Record<DayPart, TuneKey> {
  is_on: boolean;
  /** 0 to 100. */
  volume: number;
  wait_seconds: number;
}

export const musicApi = {
  get: (): Promise<Music> => client.get("/music").then((r) => r.data),
  save: (music: Music): Promise<Music> => client.put("/admin/music", music).then((r) => r.data),
};
