import { isAxiosError } from "axios";
import type { ServiceUse, Tier } from "../types";

/** What the server says when a service is used up, otherwise null. */
export function usedUp(error: unknown): string | null {
  if (!isAxiosError(error) || error.response?.status !== 429) return null;
  const { detail, response, error: text } = error.response.data ?? {};
  return detail ?? response ?? text ?? "You have used all of this in your plan.";
}

export const isUsedUp = (s: ServiceUse) => s.limit !== null && s.used >= s.limit;

/** Four fifths are gone: time to say so, before the learner is stopped. */
export const isLow = (s: ServiceUse) => s.limit !== null && s.limit > 0 && !isUsedUp(s) && s.used / s.limit >= 0.8;

/** Lumi's answer and the check of the learner's words, on a usual day. */
const TOKENS_A_MESSAGE = 2500;
export const messagesLeft = (s: ServiceUse) => Math.max(1, Math.floor(((s.limit ?? 0) - s.used) / TOKENS_A_MESSAGE));

/** Learners see tokens as a part of their plan: a token means nothing to them. */
export function left(s: ServiceUse): string {
  if (s.limit === null) return "No limit";
  if (s.limit === 0) return "Not in this plan";
  if (isUsedUp(s)) return "All used";
  if (s.unit === "tokens") return `${Math.max(1, Math.round(100 - (s.used / s.limit) * 100))}% left`;
  const rest = s.limit - s.used;
  const amount = rest < 1 ? "less than 1" : Math.floor(rest);
  const one = Math.floor(rest) <= 1;
  return `${amount} ${one ? { minutes: "minute", tries: "try" }[s.unit] : s.unit} left`;
}

export const price = (tier: Tier) =>
  tier.monthly_price_cents === 0
    ? "Free"
    : `${tier.currency} ${(tier.monthly_price_cents / 100).toLocaleString("en", { maximumFractionDigits: 2 })}`;
