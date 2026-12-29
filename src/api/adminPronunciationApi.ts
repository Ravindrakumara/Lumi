import { client } from "./client";
import type { Piece } from "./lanternsApi";

export interface AdminLantern {
  id: string;
  part: number;
  /** The way an admin writes it, for example "work[ed]". */
  written: string;
  text: string;
  pieces: Piece[];
  tip: string;
  up: boolean;
  /** The checker understands Lumi's own voice saying it. */
  voice_passes: boolean;
}

export interface AdminRoad {
  level: string;
  position: number;
  is_draft: boolean;
  items: AdminLantern[];
}

export interface LanternWords {
  written: string;
  up: boolean;
  tip: string;
}

// Writing and trying new words takes about half a minute.
const SLOW = { timeout: 180_000 };
const roads = (r: { data: { roads: AdminRoad[] } }) => r.data.roads;
const at = (road: { level: string; position: number }) => `/admin/pronunciation/${road.level}/${road.position}`;

export const adminPronunciationApi = {
  list: () => client.get("/admin/pronunciation").then(roads),
  write: (level: string) => client.post(`/admin/pronunciation/${level}`, null, SLOW).then(roads),
  show: (road: AdminRoad, visible: boolean) => client.put(at(road), { is_draft: !visible }).then(roads),
  remove: (road: AdminRoad) => client.delete(at(road)).then(roads),
  /** Without words, the language model writes new ones. */
  change: (road: AdminRoad, part: number, words?: LanternWords) =>
    client.put(`${at(road)}/${part}`, words ?? {}, SLOW).then(roads),
};
