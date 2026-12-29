import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState, type FormEvent, type ReactNode } from "react";
import { plansApi, type PlanPerson, type PlansOverview } from "../../api/plansApi";
import { subscriptionApi } from "../../api/subscriptionApi";
import Button from "../../components/atoms/Button";
import Spinner from "../../components/atoms/Spinner";
import Switch from "../../components/molecules/Switch";
import type { PlanInput, Tier } from "../../types";
import { price } from "../../utils/plans";

const KEY = ["admin", "plans"];
const SERVICES = [
  { key: "talk", limit: "talk_tokens", name: "Talk with Lumi", unit: "tokens" },
  { key: "lesson", limit: "lesson_tokens", name: "Lesson help", unit: "tokens" },
  { key: "paper", limit: "paper_tokens", name: "Test papers", unit: "tokens" },
  { key: "pronunciation", limit: "pronunciation_tries", name: "Pronunciation", unit: "tries" },
  { key: "voice", limit: "voice_minutes", name: "Lumi's voice", unit: "minutes" },
] as const;
const TOKENS = SERVICES.filter((s) => s.unit === "tokens");

/** US dollars for a million tokens of Lumi's model on Amazon Bedrock, the dearest of its companies. */
const DOLLARS_PER_MILLION = 0.22;
/** Until there are enough real messages to know. */
const USUAL_TOKENS = 2500;

const NEW_PLAN: PlanInput = {
  name: "",
  monthly_price_cents: 0,
  currency: "LKR",
  resets: "day",
  is_open: false,
  talk_tokens: 150_000,
  lesson_tokens: 75_000,
  paper_tokens: 75_000,
  pronunciation_tries: 100,
  voice_minutes: 15,
};

const panel = "rounded-xl border border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-900";
const soft = "text-sm text-slate-600 dark:text-ink-400";
const strong = "font-bold text-slate-900 dark:text-ink-100";
const field =
  "mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100";
const cell = "border-t border-slate-200 px-4 py-2.5 text-left align-top dark:border-ink-700";

const count = (n: number) => Math.round(n).toLocaleString("en");
const dollars = (tokens: number) => {
  const cost = (tokens / 1_000_000) * DOLLARS_PER_MILLION;
  return cost > 0 && cost < 0.01 ? "under $0.01" : `$${cost.toFixed(2)}`;
};
const allTokens = (amounts: Record<string, number>) => TOKENS.reduce((sum, s) => sum + (amounts[s.key] ?? 0), 0);
const problemOf = (error: AxiosError<{ detail: unknown }>) =>
  typeof error.response?.data?.detail === "string" ? error.response.data.detail : "This was not saved. Please check the numbers.";

function mostCost(plan: PlanInput): string {
  const limits = TOKENS.map((s) => plan[s.limit]);
  if (limits.includes(null)) return "No limit";
  const tokens = limits.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  return dollars(tokens * (plan.resets === "day" ? 30 : 1));
}

function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
      {children}
    </p>
  );
}

export default function AdminPlansPage() {
  const { data, isError } = useQuery({ queryKey: KEY, queryFn: plansApi.overview });
  const [editing, setEditing] = useState<Tier | "new" | null>(null);

  if (isError) return <Alert>The plans could not be loaded. Please open this page again.</Alert>;
  if (!data) return <Spinner />;
  const perMessage = data.tokens_per_message ?? USUAL_TOKENS;

  return (
    <div className="max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-ink-100">Plans</h2>
          <p className={soft}>
            How much of each service a plan gives. Only you, the platform owner, can see and change this page.
          </p>
        </div>
        <Button onClick={() => setEditing("new")}>Add a plan</Button>
      </div>

      {data.waiting.length ? <Waiting people={data.waiting} plans={data.plans} /> : null}
      <Plans data={data} perMessage={perMessage} onEdit={setEditing} />
      <Used data={data} />
      {editing ? (
        <PlanForm key={editing === "new" ? "new" : editing.id} plan={editing} perMessage={perMessage} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  );
}

function Plans({ data, perMessage, onEdit }: { data: PlansOverview; perMessage: number; onEdit: (plan: Tier) => void }) {
  const rows: [string, (plan: Tier) => ReactNode][] = [
    ["Price a month", price],
    ["Learners", (plan) => count(data.people[plan.id] ?? 0)],
    ["Starts again", (plan) => (plan.resets === "day" ? "Every day" : "Every month")],
    ...SERVICES.map((s): [string, (plan: Tier) => ReactNode] => [
      s.name,
      (plan) => {
        const limit = plan[s.limit];
        if (limit === null) return "No limit";
        return (
          <>
            {count(limit)} {s.unit}
            {s.key === "talk" ? <span className={`block ${soft}`}>about {count(limit / perMessage)} messages</span> : null}
          </>
        );
      },
    ]),
    ["Highest AI cost a month", (plan) => <b>{mostCost(plan)}</b>],
  ];
  return (
    <section className={`${panel} overflow-x-auto`}>
      <table className="w-full min-w-[44rem] text-sm text-slate-800 dark:text-ink-100">
        <thead>
          <tr>
            <th className="px-4 py-3 text-left font-medium text-slate-600 dark:text-ink-400">For each learner</th>
            {data.plans.map((plan) => (
              <th key={plan.id} className="px-4 py-3 text-left align-top font-normal">
                <span className={`block text-base ${strong}`}>{plan.name}</span>
                <span className={`block ${soft}`}>{plan.is_open ? "Learners see it" : "Hidden"}</span>
                <button
                  type="button"
                  onClick={() => onEdit(plan)}
                  aria-label={`Change ${plan.name}`}
                  className="mt-1 min-h-8 font-bold text-brand-600 hover:underline dark:text-brand-300"
                >
                  Change
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, show]) => (
            <tr key={name}>
              <th scope="row" className={`${cell} font-medium`}>
                {name}
              </th>
              {data.plans.map((plan) => (
                <td key={plan.id} className={cell}>
                  {show(plan)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`border-t border-slate-200 px-4 py-3 dark:border-ink-700 ${soft}`}>
        The highest cost is for a learner who uses everything, at ${DOLLARS_PER_MILLION} for a million tokens. Your server and payment
        fees are not in it. Pronunciation and voice use no tokens: they run on your server or a free voice service.
      </p>
    </section>
  );
}

function PlanForm({ plan, perMessage, onClose }: { plan: Tier | "new"; perMessage: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const isNew = plan === "new";
  const isFree = !isNew && plan.id === "free";
  const [form, setForm] = useState<PlanInput>(isNew ? NEW_PLAN : plan);
  const [money, setMoney] = useState(String((isNew ? NEW_PLAN : plan).monthly_price_cents / 100));
  const set = (change: Partial<PlanInput>) => setForm((now) => ({ ...now, ...change }));
  const save = useMutation<Tier, AxiosError<{ detail: unknown }>>({
    mutationFn: () => {
      const { name, currency, resets, is_open } = form;
      const limits = Object.fromEntries(SERVICES.map((s) => [s.limit, form[s.limit]]));
      const body = { name: name.trim(), currency, resets, is_open, ...limits, monthly_price_cents: Math.round(Number(money) * 100) };
      return isNew ? plansApi.create(body as PlanInput) : plansApi.change(plan.id, body as PlanInput);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
      onClose();
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <Dialog open onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <DialogPanel className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-ink-900">
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-ink-100">
              {isNew ? "Add a plan" : `Change ${plan.name}`}
            </DialogTitle>
            <form onSubmit={submit} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className={soft}>
                  Name
                  <input required maxLength={40} className={field} value={form.name} onChange={(e) => set({ name: e.target.value })} />
                </label>
                <label className={soft}>
                  Price a month
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    disabled={isFree}
                    className={field}
                    value={money}
                    onChange={(e) => setMoney(e.target.value)}
                  />
                </label>
                <label className={soft}>
                  Money
                  <select className={field} value={form.currency} onChange={(e) => set({ currency: e.target.value })}>
                    <option value="LKR">LKR (rupees)</option>
                    <option value="USD">USD (dollars)</option>
                  </select>
                </label>
              </div>
              <label className={`block ${soft}`}>
                Limits start again
                <select className={field} value={form.resets} onChange={(e) => set({ resets: e.target.value as PlanInput["resets"] })}>
                  <option value="day">Every day</option>
                  <option value="month">Every month</option>
                </select>
              </label>
              <fieldset className="space-y-3">
                <legend className={strong}>Limits. Leave one empty for no limit</legend>
                {SERVICES.map((s) => (
                  <label key={s.key} className={`grid grid-cols-[minmax(0,1fr)_9rem_4rem] items-center gap-3 ${soft}`}>
                    <span>
                      {s.name}
                      {s.key === "talk" && form.talk_tokens !== null ? (
                        <small className="block">about {count(form.talk_tokens / perMessage)} messages</small>
                      ) : null}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      placeholder="No limit"
                      className={field}
                      value={form[s.limit] ?? ""}
                      onChange={(e) => set({ [s.limit]: e.target.value === "" ? null : Number(e.target.value) })}
                    />
                    <span>{s.unit}</span>
                  </label>
                ))}
              </fieldset>
              <p className="text-sm text-slate-800 dark:text-ink-100">
                Highest AI cost for one learner in a month: <b>{mostCost(form)}</b>
              </p>
              <div className="flex items-center gap-3">
                <Switch label="Learners can see this plan" checked={form.is_open} disabled={isFree} onChange={(is_open) => set({ is_open })} />
                <span className={soft}>{isFree ? "New learners start here, so it is always shown" : "Learners can see this plan"}</span>
              </div>
              {save.isError ? <Alert>{problemOf(save.error)}</Alert> : null}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" loading={save.isPending}>
                  Save
                </Button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
}

function Who({ person }: { person: PlanPerson }) {
  return (
    <>
      <span className={`block ${strong}`}>{person.name || "No name"}</span>
      <span className={`block break-all ${soft}`}>{person.email}</span>
    </>
  );
}

function Waiting({ people, plans }: { people: PlanPerson[]; plans: Tier[] }) {
  const queryClient = useQueryClient();
  const approve = useMutation({
    mutationFn: (p: PlanPerson) => subscriptionApi.adminUpdate(p.user_id, { tier_id: p.wants! }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
  const nameOf = (id: string | null) => plans.find((p) => p.id === id)?.name ?? "a bigger plan";
  return (
    <section className={`${panel} p-4`}>
      <h3 className={strong}>Waiting for a bigger plan</h3>
      <p className={soft}>Lumi cannot take payments yet, so change the plan after they have paid you.</p>
      <ul className="mt-2 divide-y divide-slate-200 dark:divide-ink-700">
        {people.map((p) => (
          <li key={p.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <Who person={p} />
            </div>
            <span className={soft}>
              {p.plan} → <b>{nameOf(p.wants)}</b>
            </span>
            <Button disabled={!p.wants} loading={approve.isPending && approve.variables === p} onClick={() => approve.mutate(p)}>
              Move to {nameOf(p.wants)}
            </Button>
          </li>
        ))}
      </ul>
      {approve.isError ? <Alert>The plan was not changed. Please try again.</Alert> : null}
    </section>
  );
}

function Used({ data }: { data: PlansOverview }) {
  const tokens = allTokens(data.totals);
  return (
    <section className={panel}>
      <div className="p-4">
        <h3 className={strong}>Used in the last 30 days</h3>
        <p className={soft}>
          {count(data.learners)} learners sent {count(data.messages)} messages. All tokens: {count(tokens)}. AI cost: {dollars(tokens)}.
        </p>
        <dl className="mt-3 flex flex-wrap gap-x-10 gap-y-3">
          {SERVICES.map((s) => (
            <div key={s.key}>
              <dt className={soft}>{s.name}</dt>
              <dd className={strong}>
                {count(data.totals[s.key] ?? 0)} <span className="font-normal">{s.unit}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {data.top.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm text-slate-800 dark:text-ink-100">
            <thead>
              <tr className="text-slate-600 dark:text-ink-400">
                {["Who used the most", "Plan", ...SERVICES.map((s) => `${s.name} (${s.unit})`), "AI cost"].map((name) => (
                  <th key={name} className="px-4 py-2 text-left align-bottom font-medium">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.top.map((p) => (
                <tr key={p.user_id}>
                  <td className={cell}>
                    <Who person={p} />
                  </td>
                  <td className={cell}>{p.plan}</td>
                  {SERVICES.map((s) => (
                    <td key={s.key} className={cell}>
                      {count(p.amounts[s.key] ?? 0)}
                    </td>
                  ))}
                  <td className={cell}>{dollars(allTokens(p.amounts))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={`px-4 pb-4 ${soft}`}>Token counting started today. The first numbers come with the next message.</p>
      )}
    </section>
  );
}
