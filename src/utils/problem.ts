import type { AxiosError } from "axios";

/** The server's own words about what is wrong, or a friendly general line. */
export function problemOf(error: unknown): string {
  const detail = (error as AxiosError<{ detail?: unknown }> | null)?.response?.data?.detail;
  return typeof detail === "string" ? detail : "This did not work. Check the internet and try again.";
}
