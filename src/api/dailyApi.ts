import { client } from "./client";

export interface Choices {
  question: string;
  choices: string[];
}

export interface Daily {
  level: string;
  theme: string;
  listen: { questions: Choices[]; done: boolean };
  read: { text: string; questions: Choices[]; done: boolean };
  write: { task: string; least: number; done: boolean };
}

export interface Marked {
  right: boolean;
  answer: string;
  why?: string | null;
}

export interface ReviewItem {
  id: number;
  /** What the learner said or wrote with a mistake; null for a lesson question. */
  said: string | null;
  question: string;
  choices: string[] | null;
  hint: string | null;
}

export interface WeeklyQuestion {
  id: string;
  listen: boolean;
  text: string | null;
  question: string;
  choices: string[] | null;
  hint: string | null;
}

export interface Weekly {
  open: boolean;
  last: { right: number; total: number; day: string } | null;
  questions: WeeklyQuestion[];
}

export interface WeeklyResult {
  right: number;
  total: number;
  before: { right: number; total: number } | null;
  results: Record<string, Marked>;
}

export interface SmallSteps {
  level: string;
  /** 0 to 4. */
  done: number;
  all: number;
  /** Such as "B1.2"; null when all four are done. */
  next: string | null;
  left: { key: "lessons" | "lanterns" | "words"; have: number; need: number }[];
}

const sound = (url: string, params?: Record<string, string>): Promise<Blob> =>
  client.get(url, { params, responseType: "blob" }).then((r) => r.data);

export const dailyApi = {
  get: (): Promise<Daily> => client.get("/daily").then((r) => r.data),
  sound: () => sound("/daily/sound"),
  answer: (part: "listen" | "read", answers: string[]): Promise<{ results: Marked[]; text: string | null }> =>
    client.post(`/daily/${part}`, { answers }).then((r) => r.data),
  write: (text: string): Promise<{ words: number; tips: { said: string | null; better: string }[] }> =>
    client.post("/daily-writing", { text }).then((r) => r.data),

  review: (): Promise<{ items: ReviewItem[]; more: boolean }> => client.get("/review").then((r) => r.data),
  answerReview: (id: number, answer: string): Promise<Marked> => client.post(`/review/${id}`, { answer }).then((r) => r.data),

  weekly: (): Promise<Weekly> => client.get("/weekly").then((r) => r.data),
  weeklySound: (id: string) => sound("/weekly/sound", { id }),
  finishWeekly: (answers: Record<string, string>): Promise<WeeklyResult> =>
    client.post("/weekly", { answers }).then((r) => r.data),

  steps: (): Promise<SmallSteps> => client.get("/steps").then((r) => r.data),
};
