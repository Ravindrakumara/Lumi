import { client } from "./client";

/** What each of the seven lanterns practises. */
export const LANTERNS = ["Voice check", "Single sounds", "Word endings", "The strong part", "Strong words", "Joined words", "Up and down"];

/** One piece of a word (parts 2-4), or one word of a sentence. */
export interface Piece {
  text: string;
  /** The sound to practise, or what is said strongly. */
  mark: boolean;
  /** How high it is said, for "Up and down". Negative is higher. */
  height?: number;
}

export interface LanternItem {
  id: string;
  /** 1-7: which lantern. */
  part: number;
  text: string;
  pieces: Piece[];
  tip: string;
  scored: boolean;
}

export interface LanternRoad {
  level: string;
  road: number;
  /** The parts that are lit, 1-7. */
  lit: number[];
  items: LanternItem[];
}

export interface Spoken {
  /** The practised sound was clear. */
  passed: boolean;
  /** The lantern is lit, by a clear sound or after enough tries. */
  lit: boolean;
  /** Something like these words was said. */
  heard: boolean;
  /** One answer for each piece. */
  clear: boolean[];
  /** 0-100, or null for the parts that are practice only. */
  score: number | null;
  road: LanternRoad;
}

export const lanternsApi = {
  road: (): Promise<LanternRoad> => client.get("/lanterns").then((r) => r.data),

  /** Lumi's voice, and the seconds where it begins and ends. */
  sound: (id: string): Promise<{ audio: string; from: number; to: number }> =>
    client.get(`/lanterns/${id}/sound`).then((r) => r.data),

  speak: (id: string, recording: Blob): Promise<Spoken> => {
    const form = new FormData();
    form.append("file", recording, recording.type.includes("mp4") ? "voice.mp4" : "voice.webm");
    return client
      .post(`/lanterns/${id}/speak`, form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 120_000 })
      .then((r) => r.data);
  },
};
