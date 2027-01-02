import { client } from "./client";

export interface Analytics {
  learners: number;
  new: number;
  active_week: number;
  active_month: number;
  lessons_finished: number;
  tests_finished: number;
  recordings: number;
  levels: { level: string; learners: number }[];
  without_level: number;
  days: { day: string; people: number; messages: number; answers: number }[];
  popular: { title: string; level: string | null; times: number }[];
}

export type Strictness = "strict" | "moderate" | "standard";

export interface SafetyRule {
  tier_id: string;
  name: string;
  age_min: number | null;
  age_max: number | null;
  allowed_topics: string[];
  filter_strictness: Strictness;
  version: number;
}

export interface TestRecord {
  id: string;
  status: string;
  policy_tier_snapshot: string;
  turn_count: number;
  started_at: string;
  completed_at: string | null;
  result_cefr_level: string | null;
}

export const adminInsightsApi = {
  analytics: (): Promise<Analytics> => client.get("/admin/analytics").then((r) => r.data),
  safetyRules: (): Promise<SafetyRule[]> => client.get("/admin/guardrail-policy").then((r) => r.data.tiers),
  saveSafetyRule: ({ tier_id, ...change }: Pick<SafetyRule, "tier_id" | "allowed_topics" | "filter_strictness">): Promise<SafetyRule> =>
    client.put(`/admin/guardrail-policy/${tier_id}`, change).then((r) => r.data),
  testRecords: (): Promise<TestRecord[]> => client.get("/admin/assessment-sessions").then((r) => r.data.sessions),
};
