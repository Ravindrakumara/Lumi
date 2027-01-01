import { client } from "./client";

export type Speed = "slow" | "normal" | "fast";

export interface Twister {
  id: string;
  /** Such as "th, as in think". */
  sound: string;
  how: string;
  text: string;
}

export interface TwisterResult {
  heard: boolean;
  passed: boolean;
  /** One answer for each word. */
  clear: boolean[];
  /** A hard word in small steps, such as help, helped. */
  steps: { word: string; steps: string[] } | null;
}

export const twistersApi = {
  /** `mine`: the first one is for the learner's own weakest sound. */
  list: (): Promise<{ mine: boolean; twisters: Twister[] }> => client.get("/twisters").then((r) => r.data),

  sound: (id: string, speed: Speed, step?: string): Promise<string> =>
    client.get(`/twisters/${id}/sound`, { params: { speed, step } }).then((r) => `data:audio/mpeg;base64,${r.data.audio}`),

  speak: (id: string, recording: Blob): Promise<TwisterResult> => {
    const form = new FormData();
    form.append("file", recording, recording.type.includes("mp4") ? "voice.mp4" : "voice.webm");
    return client
      .post(`/twisters/${id}/speak`, form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 120_000 })
      .then((r) => r.data);
  },
};
