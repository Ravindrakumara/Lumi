import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState, type FormEvent, type ReactNode } from "react";
import { plansApi, type PlanPerson, type PlansOverview } from "../../api/plansApi";
import { subscriptionApi } from "../../api/subscriptionApi";
import Button from "../../components/atoms/Button";
import Spinner from "../../components/atoms/Spinner";
import Switch from "../../components/molecules/Switch";
import type { FeatureKey, PlanInput, Tier } from "../../types";
import { price } from "../../utils/plans";
import { allTokens, count, dollars, DOLLARS_PER_MILLION, SERVICES, TOKENS } from "./usage";

const KEY = ["admin", "plans"];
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
  features: [],
  trial_days: null,
};

/** What a plan can open, in the words of the learner. */
const FEATURES: [FeatureKey, string][] = [
  ["talk_corrections", "Corrections while you talk"],
  ["lesson_speaking", "Speaking in lessons"],
  ["role_play", "Role play"],
  ["growth", "Progress over time"],
];

const panel = "rounded-xl border border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-900";
const soft = "text-sm text-slate-600 dark:text-ink-400";
const strong = "font-bold text-slate-900 dark:text-ink-100";
const field =
  "mt-1 block min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100";
const cell = "border-t border-slate-200 px-4 py-2.5 text-left align-top dark:border-ink-700";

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
      <MonthlyBills />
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
    ...FEATURES.map(([key, name]): [string, (plan: Tier) => ReactNode] => [name, (plan) => (plan.features.includes(key) ? <b>Yes</b> : "No")]),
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
                <span className={`block ${soft}`}>{plan.id === "trial" ? `Every new learner, ${plan.trial_days ?? 0} days` : plan.is_open ? "Learners see it" : "Hidden"}</span>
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
  const isTrial = !isNew && plan.id === "trial";
  const [form, setForm] = useState<PlanInput>(isNew ? NEW_PLAN : plan);
  const [money, setMoney] = useState(String((isNew ? NEW_PLAN : plan).monthly_price_cents / 100));
  const set = (change: Partial<PlanInput>) => setForm((now) => ({ ...now, ...change }));
  const save = useMutation<Tier, AxiosError<{ detail: unknown }>>({
    mutationFn: () => {
      const { name, currency, resets, is_open, features, trial_days } = form;
      const limits = Object.fromEntries(SERVICES.map((s) => [s.limit, form[s.limit]]));
      const body = { name: name.trim(), currency, resets, is_open, features, trial_days, ...limits, monthly_price_cents: Math.round(Number(money) * 100) };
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
                    disabled={isFree || isTrial}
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
              <fieldset className="space-y-2">
                <legend className={strong}>Features in this plan</legend>
                <p className={soft}>The talk, lessons, daily tasks, words and the card with the better sentence are in every plan.</p>
                {FEATURES.map(([key, name]) => (
                  <div key={key} className="flex items-center gap-3">
                    <Switch
                      label={name}
                      checked={form.features.includes(key)}
                      onChange={(on) => set({ features: on ? [...form.features, key] : form.features.filter((f) => f !== key) })}
                    />
                    <span className={soft}>{name}</span>
                  </div>
                ))}
              </fieldset>
              {isTrial ? (
                <label className={`block ${soft}`}>
                  Days of the trial, for each new learner. 0: no trial
                  <input
                    required
                    type="number"
                    min={0}
                    max={90}
                    step={1}
                    className={field}
                    value={form.trial_days ?? ""}
                    onChange={(e) => set({ trial_days: e.target.value === "" ? null : Number(e.target.value) })}
                  />
                </label>
              ) : null}
              <p className="text-sm text-slate-800 dark:text-ink-100">
                Highest AI cost for one learner in a month: <b>{mostCost(form)}</b>
              </p>
              <div className="flex items-center gap-3">
                <Switch label="Learners can see this plan" checked={form.is_open} disabled={isFree || isTrial} onChange={(is_open) => set({ is_open })} />
                <span className={soft}>{isFree ? "Learners come here after the trial, so it is always shown" : isTrial ? "Nobody can choose the trial. New learners get it once" : "Learners can see this plan"}</span>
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
    // Saving the plan they have already says no to the request.
    mutationFn: ({ person, tierId }: { person: PlanPerson; tierId: string }) => subscriptionApi.adminUpdate(person.user_id, { tier_id: tierId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
  const nameOf = (id: string | null) => plans.find((p) => p.id === id)?.name ?? "another plan";
  return (
    <section className={`${panel} p-4`}>
      <h3 className={strong}>Waiting for another plan</h3>
      <p className={soft}>Lumi cannot take payments yet, so move a learner up after they have paid you. Only you can let a learner move down.</p>
      <ul className="mt-2 divide-y divide-slate-200 dark:divide-ink-700">
        {people.map((p) => (
          <li key={p.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <Who person={p} />
            </div>
            <span className={soft}>
              {p.plan} → <b>{nameOf(p.wants)}</b>
            </span>
            <span className="flex gap-2">
              <Button variant="secondary" disabled={approve.isPending} onClick={() => approve.mutate({ person: p, tierId: plans.find((plan) => plan.name === p.plan)!.id })}>
                Keep {p.plan}
              </Button>
              <Button
                disabled={!p.wants || approve.isPending}
                loading={approve.isPending && approve.variables.person === p && approve.variables.tierId === p.wants}
                onClick={() => approve.mutate({ person: p, tierId: p.wants! })}
              >
                Move to {nameOf(p.wants)}
              </Button>
            </span>
          </li>
        ))}
      </ul>
      {approve.isError ? <Alert>The plan was not changed. Please try again.</Alert> : null}
    </section>
  );
}

/** Makes the bills of the last full month. Asking twice never makes a bill twice. */
function MonthlyBills() {
  const make = useMutation({ mutationFn: plansApi.makeBills });
  return (
    <section className={`${panel} flex flex-wrap items-center justify-between gap-3 p-4`}>
      <div>
        <h3 className={strong}>Bills of last month</h3>
        <p className={soft}>Makes one bill for each learner on a paid plan. A bill that is there already is not made again.</p>
        <p role="status" className="mt-1 text-sm font-medium text-slate-900 dark:text-ink-100">
          {make.data
            ? `${make.data.generated} new ${make.data.generated === 1 ? "bill" : "bills"} from ${make.data.period_start} to ${make.data.period_end}. ${make.data.skipped_existing} were there already.`
            : ""}
        </p>
        {make.isError ? <Alert>The bills were not made. Please try again.</Alert> : null}
      </div>
      <Button variant="secondary" loading={make.isPending} onClick={() => make.mutate()}>
        Make the bills
      </Button>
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
