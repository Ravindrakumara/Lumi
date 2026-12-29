import type { FirebaseOptions } from "firebase/app";
import { client } from "./client";

export type Way = "email" | "push";
export type Walker = "girl" | "boy";
export type TimeOfDay = "morning" | "day" | "evening" | "night";
export type MessageStatus = "waiting" | "sending" | "sent" | "failed" | "off";

export interface MessageKind {
  key: string;
  who: "learner" | "parent" | "admin";
  name: string;
  when: string;
  has: Record<Way, boolean>;
  /** Only the ways Lumi can send it. */
  on: Partial<Record<Way, boolean>>;
}

export interface MessagesOverview {
  is_on: boolean;
  ready: Record<Way, boolean>;
  last_30_days: Partial<Record<MessageStatus, number>>;
  notices: MessageKind[];
}

export interface MessageRecord {
  id: number;
  notice: string;
  way: Way;
  reason: string;
  to: string | null;
  title: string | null;
  status: MessageStatus;
  problem: string | null;
  tries: number;
  created_at: string;
  sent_at: string | null;
}

export interface OpenRecord extends MessageRecord {
  words: string | null;
  views: { at: string; by: string | null }[];
}

export interface RecordFilters {
  who: string;
  notice: string;
  way: string;
  status: string;
  first: string;
  last: string;
}

export const messagesApi = {
  phoneSetup: (): Promise<{ ready: boolean; config: FirebaseOptions | null; key: string | null }> =>
    client.get("/messages/phone-setup").then((r) => r.data),
  addPhone: (token: string) => client.put("/messages/device", { token }),

  overview: (): Promise<MessagesOverview> => client.get("/admin/messages").then((r) => r.data),
  turn: (key: string, is_on: boolean): Promise<MessagesOverview> =>
    client.put("/admin/messages/switch", { key, is_on }).then((r) => r.data),
  preview: (
    key: string,
    walker: Walker,
    time: TimeOfDay,
  ): Promise<{ subject: string | null; html: string | null; pushes: { title: string; body: string }[] }> =>
    client.get(`/admin/messages/preview/${key}`, { params: { walker, time } }).then((r) => r.data),
  test: (body: { notice: string; way: Way; walker: Walker; time: TimeOfDay }): Promise<{ status: MessageStatus; problem: string | null }> =>
    client.post("/admin/messages/test", body).then((r) => r.data),
  records: (filters: RecordFilters, page: number): Promise<{ total: number; page_size: number; records: MessageRecord[] }> =>
    client
      .get("/admin/messages/records", {
        params: { ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)), page },
      })
      .then((r) => r.data),
  open: (id: number): Promise<OpenRecord> => client.get(`/admin/messages/records/${id}`).then((r) => r.data),
};
