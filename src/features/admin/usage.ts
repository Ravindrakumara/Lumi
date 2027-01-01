export const SERVICES = [
  { key: "talk", limit: "talk_tokens", name: "Talk with Lumi", unit: "tokens" },
  { key: "lesson", limit: "lesson_tokens", name: "Lesson help", unit: "tokens" },
  { key: "paper", limit: "paper_tokens", name: "Test papers", unit: "tokens" },
  { key: "pronunciation", limit: "pronunciation_tries", name: "Pronunciation", unit: "tries" },
  { key: "voice", limit: "voice_minutes", name: "Lumi's voice", unit: "minutes" },
] as const;
export const TOKENS = SERVICES.filter((s) => s.unit === "tokens");

/** US dollars for a million tokens of Lumi's model on Amazon Bedrock, the dearest of its companies. */
export const DOLLARS_PER_MILLION = 0.22;
export const count = (n: number) => Math.round(n).toLocaleString("en");
export const dollars = (tokens: number) => {
  const cost = (tokens / 1_000_000) * DOLLARS_PER_MILLION;
  return cost > 0 && cost < 0.01 ? "under $0.01" : `$${cost.toFixed(2)}`;
};
export const allTokens = (amounts: Record<string, number>) => TOKENS.reduce((sum, s) => sum + (amounts[s.key] ?? 0), 0);
