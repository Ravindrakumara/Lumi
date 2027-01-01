import { client } from "./client";

export interface SecurityEvents {
  /** How often each kind happened in 7 days. */
  week: { what: string; count: number }[];
  events: { id: number; at: string; what: string; email: string | null; address: string | null }[];
}

export const securityApi = {
  events: (): Promise<SecurityEvents> => client.get("/admin/security/events").then((r) => r.data),
};
