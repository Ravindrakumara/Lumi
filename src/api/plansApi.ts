import type { PlanInput, Tier } from "../types";
import { client } from "./client";

export interface PlanPerson {
  user_id: string;
  name: string;
  email: string;
  plan: string;
  wants: string | null;
  amounts: Record<string, number>;
}

export interface PlansOverview {
  plans: Tier[];
  /** Plan id: how many learners. */
  people: Record<string, number>;
  /** Service: how much was used in the last 30 days. */
  totals: Record<string, number>;
  messages: number;
  learners: number;
  /** Null until enough messages were counted. */
  tokens_per_message: number | null;
  top: PlanPerson[];
  waiting: PlanPerson[];
}

export const plansApi = {
  overview: (): Promise<PlansOverview> => client.get("/admin/plans").then((r) => r.data),
  create: (plan: PlanInput): Promise<Tier> => client.post("/admin/plans", plan).then((r) => r.data),
  change: (id: string, plan: PlanInput): Promise<Tier> => client.put(`/admin/plans/${id}`, plan).then((r) => r.data),
};
