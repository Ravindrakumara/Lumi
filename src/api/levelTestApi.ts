import { client } from "./client";

export type ChoicePartName = "listening" | "reading";

export interface PartState {
  attempt_id: string;
  number: number;
  total: number;
  question: { item: string; text: string; options: string[]; passage: string | null } | null;
  result: { level: string; correct: number; overall: string | null; feedback: string } | null;
}

export const levelTestApi = {
  /** Latest finished levels of the reading and typing parts. */
  skills: (): Promise<{ reading: string | null; typing: string | null }> =>
    client.get("/level-test/skills").then((r) => r.data),

  start: (part: ChoicePartName): Promise<PartState> =>
    client.post(`/level-test/${part}/start`).then((r) => r.data),

  answer: (attemptId: string, item: string, choice: number): Promise<PartState> =>
    client.post(`/level-test/attempts/${attemptId}/answer`, { item, choice }).then((r) => r.data),

  audio: (attemptId: string, voice: string): Promise<Blob> =>
    client
      .get(`/level-test/attempts/${attemptId}/audio`, { params: { voice }, responseType: "blob" })
      .then((r) => r.data),

  typingTask: (): Promise<{ task: string; min_words: number }> =>
    client.get("/level-test/typing/task").then((r) => r.data),

  submitTyping: (text: string): Promise<PartState> =>
    client.post("/level-test/typing", { text }).then((r) => r.data),
};
