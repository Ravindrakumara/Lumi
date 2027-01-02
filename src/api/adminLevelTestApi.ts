import { client } from "./client";

export type ItemKind = "listening" | "reading" | "writing" | "picture" | "topic" | "written_example" | "spoken_example";

export type AgeGroup = "child" | "teen" | "adult" | "general" | "everyone";

export interface ItemWords {
  text: string;
  question: string;
  /** The three answers, or the parts of a writing task. */
  options: string[];
  right_option: number | null;
  age_group: AgeGroup;
  picture: string | null;
}

interface Marks {
  right: number;
  /** More than one level away. */
  far: number;
}

export interface LevelTestItem {
  id: number;
  kind: ItemKind;
  cefr_level: string;
  number: number;
  text: string;
  question: string | null;
  options: string[] | null;
  right_option: number | null;
  age_group: AgeGroup;
  picture: string | null;
  state: "draft" | "ready" | "off";
  /** The marking with today's examples and with this one. */
  checked: { before: Marks; after: Marks; total: number; good: boolean } | null;
}

export interface LevelTestItems {
  items: LevelTestItem[];
  /** Questions that every level needs. */
  least: number;
  groups: Record<ItemKind, AgeGroup[]>;
  pictures: string[];
}

const AT = "/admin/level-test";
const data = (r: { data: LevelTestItems }) => r.data;

/** Every change answers with the whole list. */
export const adminLevelTestApi = {
  list: () => client.get(AT).then(data),
  add: (kind: ItemKind, cefr_level: string, words: ItemWords) => client.post(AT, { kind, cefr_level, ...words }).then(data),
  change: (id: number, words: ItemWords) => client.put(`${AT}/${id}`, words).then(data),
  remove: (id: number) => client.delete(`${AT}/${id}`).then(data),
  /** Marks answers with a known level: this takes up to a minute. */
  check: (id: number) => client.post(`${AT}/${id}/check`, null, { timeout: 120_000 }).then(data),
  readyTogether: (ids: number[]) => client.post(`${AT}/ready`, { ids }).then(data),
  ready: (id: number) => client.post(`${AT}/${id}/ready`).then(data),
  off: (id: number) => client.post(`${AT}/${id}/off`).then(data),
};
