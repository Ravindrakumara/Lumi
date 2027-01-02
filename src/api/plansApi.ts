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

export interface PlanUser {
  id: string;
  name: string;
  email: string;
  is_admin: boolean;
  level: string | null;
  joined: string;
  last_login: string | null;
  plan: Tier;
  /** The plan this learner is waiting for. */
  wants: string | null;
  today: Record<string, number>;
  month: Record<string, number>;
  bills: {
    id: string;
    number: string;
    plan: string;
    from: string;
    to: string;
    amount_cents: number;
    currency: string;
    status: string;
  }[];
}

export const plansApi = {
  person: (id: string): Promise<PlanUser> => client.get(`/admin/plans/people/${id}`).then((r) => r.data),

  makeBills: (): Promise<{ generated: number; skipped_existing: number; period_start: string; period_end: string }> =>
    client.post("/admin/invoices/generate", {}).then((r) => r.data),

  overview: (): Promise<PlansOverview> => client.get("/admin/plans").then((r) => r.data),
  create: (plan: PlanInput): Promise<Tier> => client.post("/admin/plans", plan).then((r) => r.data),
  change: (id: string, plan: PlanInput): Promise<Tier> => client.put(`/admin/plans/${id}`, plan).then((r) => r.data),
};
