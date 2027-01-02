import { client } from "./client";

export interface Situation {
  id: string;
  title: string;
  about: string;
  /** Whom Lumi plays. */
  who: string;
  /** Lumi's first words. */
  first: string;
  goals: string[];
}

export interface RolePlayFeedback {
  id: string;
  title: string;
  turns: number;
  /** Long enough to say something about it. */
  enough: boolean;
  well: string[];
  best: string[];
  practise: { said: string; better: string; why: string | null }[];
  more: number;
}

/** A role play is a talk with this kind of conversation id. */
export const isRolePlay = (sessionId: string) => sessionId.startsWith("role-");

export const rolePlayApi = {
  list: (): Promise<{ situations: Situation[]; closed: string | null }> => client.get("/role-plays").then((r) => r.data),
  start: (id: string): Promise<Situation & { session_id: string }> => client.post(`/role-plays/${id}/start`).then((r) => r.data),
  feedback: (sessionId: string): Promise<RolePlayFeedback> => client.get(`/role-plays/${sessionId}/feedback`).then((r) => r.data),
};
