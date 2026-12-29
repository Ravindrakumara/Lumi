import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState, type ReactNode } from "react";
import {
  messagesApi,
  type MessageKind,
  type MessageStatus,
  type MessagesOverview,
  type RecordFilters,
  type TimeOfDay,
  type Walker,
  type Way,
} from "../../api/messagesApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Spinner from "../../components/atoms/Spinner";
import Switch from "../../components/molecules/Switch";
import { usePhoneMessages } from "../../hooks/usePhoneMessages";
import { ThisPhone } from "../settings/MessageChoices";

const KEY = ["admin", "messages"];
const WAYS: [Way, string][] = [
  ["email", "Email"],
  ["push", "Phone"],
];
const WHO = { learner: "Student", parent: "Parent", admin: "Admin" };
const STATUS: Record<MessageStatus, [string, "success" | "warning" | "neutral"]> = {
  sent: ["Sent", "success"],
  waiting: ["Waiting", "warning"],
  sending: ["Sending", "warning"],
  failed: ["Failed", "warning"],
  off: ["Not sent", "neutral"],
};
const NO_FILTERS: RecordFilters = { who: "", notice: "", way: "", status: "", first: "", last: "" };

const panel = "rounded-xl border border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-900";
const soft = "text-sm text-slate-600 dark:text-ink-400";
const strong = "font-bold text-slate-900 dark:text-ink-100";
const field =
  "mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100";

const when = (value: string) => new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
      {children}
    </p>
  );
}

export default function AdminMessagesPage() {
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({ queryKey: KEY, queryFn: messagesApi.overview });
  const turn = useMutation({
    mutationFn: ({ key, on }: { key: string; on: boolean }) => messagesApi.turn(key, on),
    onSuccess: (now) => queryClient.setQueryData(KEY, now),
  });
  const [shown, setShown] = useState("welcome");
  const phone = usePhoneMessages();
  const flip = (key: string, on: boolean) => turn.mutate({ key, on });

  if (isError) return <Alert>The messages could not be loaded. Please open this page again.</Alert>;
  if (!data) return <Spinner />;
  const kind = data.notices.find((n) => n.key === shown) ?? data.notices[0];

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-ink-100">Messages</h2>
        <p className={soft}>Every email and phone message from Lumi. Only you, the platform owner, can see and change this page.</p>
      </div>

      <section className={`${panel} flex flex-wrap items-center gap-x-8 gap-y-4 p-4`}>
        <div className="flex items-center gap-3">
          <Switch
            label="Send messages"
            checked={data.is_on}
            disabled={turn.isPending}
            onChange={(on) =>
              (!on || confirm("Lumi will start to send messages to real learners. Turn it on?")) && flip("all", on)
            }
          />
          <div>
            <p className={strong}>{data.is_on ? "Lumi sends messages" : "Lumi sends nothing"}</p>
            <p className={soft}>The main switch</p>
          </div>
        </div>
        {WAYS.map(([way, name]) => (
          <div key={way}>
            <p className={strong}>{name}</p>
            <p className={soft}>{data.ready[way] ? "Ready" : "Not set up yet"}</p>
          </div>
        ))}
        <Counts counts={data.last_30_days} />
        {phone.ready ? (
          <div className="w-full">
            <ThisPhone phone={phone} />
          </div>
        ) : null}
        {turn.isError ? <Alert>This was not saved. Please try again.</Alert> : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Kinds notices={data.notices} shown={kind.key} onShow={setShown} onTurn={flip} busy={turn.isPending} />
        <Preview key={kind.key} kind={kind} ready={data.ready} />
      </div>
      <Records notices={data.notices} />
    </div>
  );
}

function Counts({ counts }: { counts: MessagesOverview["last_30_days"] }) {
  return (
    <div>
      <p className={strong}>Last 30 days</p>
      <p className={soft}>
        {counts.sent ?? 0} sent, {counts.failed ?? 0} failed
      </p>
    </div>
  );
}

function Kinds({
  notices,
  shown,
  onShow,
  onTurn,
  busy,
}: {
  notices: MessageKind[];
  shown: string;
  onShow: (key: string) => void;
  onTurn: (key: string, on: boolean) => void;
  busy: boolean;
}) {
  return (
    <section className={`${panel} overflow-hidden`}>
      <div className="grid grid-cols-[minmax(0,1fr)_4rem_4rem] gap-2 border-b border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 dark:border-ink-700 dark:text-ink-400">
        <span>Message</span>
        <span className="text-center">Email</span>
        <span className="text-center">Phone</span>
      </div>
      <ul className="divide-y divide-slate-200 dark:divide-ink-700">
        {notices.map((n) => (
          <li
            key={n.key}
            className={`grid grid-cols-[minmax(0,1fr)_4rem_4rem] items-center gap-2 px-4 py-2.5 ${n.key === shown ? "bg-brand-50 dark:bg-ink-800" : ""}`}
          >
            <button type="button" aria-pressed={n.key === shown} onClick={() => onShow(n.key)} className="text-left">
              <span className={`block ${strong} hover:underline`}>
                {n.name} <span className="font-normal text-slate-600 dark:text-ink-400">({WHO[n.who]})</span>
              </span>
              <span className={`block ${soft}`}>
                {n.who === "parent" ? "Not sent yet: Lumi does not ask for a parent's email." : n.when}
              </span>
            </button>
            {WAYS.map(([way, name]) => (
              <span key={way} className="text-center">
                {n.on[way] === undefined ? (
                  <span className={soft}>–</span>
                ) : (
                  <Switch
                    label={`${n.name}, ${name}`}
                    checked={n.on[way]}
                    disabled={busy}
                    onChange={(on) => onTurn(`${n.key}:${way}`, on)}
                  />
                )}
              </span>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Preview({ kind, ready }: { kind: MessageKind; ready: Record<Way, boolean> }) {
  const queryClient = useQueryClient();
  const [walker, setWalker] = useState<Walker>("girl");
  const [time, setTime] = useState<TimeOfDay>("evening");
  const { data } = useQuery({
    queryKey: [...KEY, "preview", kind.key, walker, time],
    queryFn: () => messagesApi.preview(kind.key, walker, time),
    placeholderData: (before) => before,
  });
  const test = useMutation<{ status: MessageStatus; problem: string | null }, AxiosError<{ detail: string }>, Way>({
    mutationFn: (way) => messagesApi.test({ notice: kind.key, way, walker, time }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...KEY, "records"] }),
  });
  const result = test.data?.status === "sent" ? "Sent to you." : (test.data?.problem ?? "");

  return (
    <section className={`${panel} self-start p-4`}>
      <h3 className={strong}>{kind.name}</h3>
      {kind.has.email ? (
        <div className="my-3 flex flex-wrap gap-3">
          {kind.who !== "admin" ? (
            <label className={soft}>
              Picture
              <select className={field} value={walker} onChange={(e) => setWalker(e.target.value as Walker)}>
                <option value="girl">Girl</option>
                <option value="boy">Boy</option>
              </select>
            </label>
          ) : null}
          <label className={soft}>
            Time of day
            <select className={field} value={time} onChange={(e) => setTime(e.target.value as TimeOfDay)}>
              <option value="morning">Morning</option>
              <option value="day">Day</option>
              <option value="evening">Evening</option>
              <option value="night">Night</option>
            </select>
          </label>
        </div>
      ) : null}
      {data?.pushes.map((push) => (
        <div key={push.title} className="my-2 flex gap-3 rounded-2xl bg-slate-100 p-3 dark:bg-ink-800">
          <img src="/mail-icon.png" alt="" className="size-9" />
          <div className="text-sm text-slate-800 dark:text-ink-100">
            <p className="font-bold">{push.title}</p>
            <p>{push.body}</p>
          </div>
        </div>
      ))}
      {data?.html ? (
        <>
          <p className={`mb-2 mt-3 ${soft}`}>
            Subject: <span className={strong}>{data.subject}</span>
          </p>
          <iframe
            title={`Email: ${kind.name}`}
            sandbox=""
            srcDoc={`<body style="margin:0">${data.html}</body>`}
            className="h-[620px] w-full rounded-xl border border-slate-200 bg-white dark:border-ink-700"
          />
        </>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {WAYS.filter(([way]) => kind.has[way]).map(([way, name]) => (
          <Button
            key={way}
            variant="secondary"
            disabled={!ready[way] || test.isPending}
            onClick={() => test.mutate(way)}
          >
            {way === "email" ? "Email it to me" : "Send it to my phone"}
            {ready[way] ? "" : ` (${name.toLowerCase()} is not set up)`}
          </Button>
        ))}
        <p role="status" className={soft}>
          {test.isPending ? "Sending…" : test.isError ? (test.error.response?.data?.detail ?? "This did not work.") : result}
        </p>
      </div>
    </section>
  );
}

function Records({ notices }: { notices: MessageKind[] }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<number | null>(null);
  const { data, isError } = useQuery({
    queryKey: [...KEY, "records", filters, page],
    queryFn: () => messagesApi.records(filters, page),
    placeholderData: (before) => before,
  });
  const names = Object.fromEntries(notices.map((n) => [n.key, n.name]));
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const set = (name: keyof RecordFilters) => (e: { target: { value: string } }) => {
    setFilters({ ...filters, [name]: e.target.value });
    setPage(1);
    setOpened(null);
  };

  return (
    <section className={`${panel} p-4`}>
      <h3 className={strong}>The record</h3>
      <p className={soft}>
        Every message, newest first. Nobody can change or delete a record here. Lumi keeps it for one year, and notes who opened it.
      </p>
      <div className="my-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <label className={soft}>
          Name or email
          <input className={field} value={filters.who} onChange={set("who")} />
        </label>
        <label className={soft}>
          Message
          <select className={field} value={filters.notice} onChange={set("notice")}>
            <option value="">All</option>
            {notices.map((n) => (
              <option key={n.key} value={n.key}>
                {n.name}
              </option>
            ))}
          </select>
        </label>
        <label className={soft}>
          Way
          <select className={field} value={filters.way} onChange={set("way")}>
            <option value="">All</option>
            <option value="email">Email</option>
            <option value="push">Phone</option>
          </select>
        </label>
        <label className={soft}>
          Result
          <select className={field} value={filters.status} onChange={set("status")}>
            <option value="">All</option>
            {Object.entries(STATUS).map(([key, [label]]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className={soft}>
          From
          <input type="date" className={field} value={filters.first} onChange={set("first")} />
        </label>
        <label className={soft}>
          To
          <input type="date" className={field} value={filters.last} onChange={set("last")} />
        </label>
      </div>
      {isError ? <Alert>The record could not be loaded.</Alert> : null}
      {data && !data.records.length ? <p className={soft}>No messages here yet.</p> : null}
      <ul className="divide-y divide-slate-200 dark:divide-ink-700">
        {data?.records.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              aria-expanded={opened === r.id}
              onClick={() => setOpened(opened === r.id ? null : r.id)}
              className="grid w-full gap-x-4 gap-y-1 py-3 text-left text-sm text-slate-700 hover:bg-slate-50 sm:grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)_6rem] dark:text-ink-100 dark:hover:bg-ink-800"
            >
              <span>{when(r.created_at)}</span>
              <span className="break-words">{r.to ?? "Deleted account"}</span>
              <span>
                {names[r.notice] ?? r.notice}, {r.way === "email" ? "email" : "phone"}
              </span>
              <span>
                <Badge tone={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge>
              </span>
            </button>
            {opened === r.id ? <Opened id={r.id} /> : null}
          </li>
        ))}
      </ul>
      {pages > 1 ? (
        <div className="mt-3 flex items-center gap-3">
          <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Newer
          </Button>
          <span className={soft}>
            Page {page} of {pages}
          </span>
          <Button variant="secondary" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Older
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function Opened({ id }: { id: number }) {
  // Each opening is recorded once, so it is not asked for again by itself.
  const { data } = useQuery({
    queryKey: [...KEY, "opened", id],
    queryFn: () => messagesApi.open(id),
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
  if (!data) return <Spinner />;
  return (
    <div className="mb-3 rounded-lg bg-slate-100 p-4 text-sm text-slate-800 dark:bg-ink-800 dark:text-ink-100">
      <p className="font-bold">{data.title ?? "The words were removed with the account."}</p>
      <p className="my-2 whitespace-pre-line break-words">{data.words}</p>
      <p>Why: {data.reason}</p>
      <p>
        Tries: {data.tries}
        {data.sent_at ? `. Sent ${when(data.sent_at)}` : ""}
        {data.problem ? `. ${data.problem}` : ""}
      </p>
      <p>
        Opened by: {data.views.map((v) => `${v.by ?? "deleted account"} (${when(v.at)})`).join(", ")}
      </p>
    </div>
  );
}
