import { client } from "./client";

export interface FirstQuestion {
  key: string;
  ask: string;
  help: string;
}

export interface FirstAnswer {
  reply: string;
  /** The learner's sentence without its mistake. */
  tip: string | null;
  /** The same question once more. */
  again: boolean;
}

export const firstTalkApi = {
  questions: (): Promise<FirstQuestion[]> => client.get("/first-talk").then((r) => r.data),
  answer: (question: string, text: string): Promise<FirstAnswer> =>
    client.post("/first-talk", { question, text }).then((r) => r.data),
};
