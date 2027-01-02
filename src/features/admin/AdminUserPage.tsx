import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { plansApi } from "../../api/plansApi";
import { profileApi } from "../../api/profileApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Spinner from "../../components/atoms/Spinner";
import BirthDateField from "../../components/molecules/BirthDateField";
import { useAuthStore } from "../../store/authStore";
import { price } from "../../utils/plans";
import { problemOf } from "../../utils/problem";
import { formatCents, invoiceStatusLabel, invoiceStatusTone } from "../invoices/format";
import InvoicePreviewDialog from "../invoices/InvoicePreviewDialog";
import DeleteUserDialog from "./DeleteUserDialog";
import ManageSubscriptionDialog from "./ManageSubscriptionDialog";
import { allTokens, count, dollars, SERVICES } from "./usage";

const panel = "rounded-xl border border-slate-200 bg-white p-5 dark:border-ink-700 dark:bg-ink-900";
const soft = "text-sm text-slate-600 dark:text-ink-400";
const title = "text-lg font-bold text-slate-900 dark:text-ink-100";
const cell = "border-t border-slate-200 px-3 py-2.5 text-left dark:border-ink-700";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const month = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

/** The old date is not shown: only the learner may see it. */
function BirthDate({ userId }: { userId: string }) {
  const [born, setBorn] = useState("");
  const save = useMutation({ mutationFn: () => profileApi.setBirthDate(userId, born) });
  return (
    <section className={panel}>
      <h3 className={title}>Birth date</h3>
      <p className={`mb-3 mt-1 ${soft}`}>
        A learner can correct it one time. Change it here when they ask you again. The safety rules follow the new date at once. You do not see the
        date of today, because it is private.
      </p>
      <div className="flex max-w-lg flex-wrap items-end gap-3">
        <BirthDateField id="admin-birth" value="" onChange={setBorn} />
        <Button disabled={!born} loading={save.isPending} onClick={() => save.mutate()}>
          Save the new date
        </Button>
      </div>
      {save.isSuccess ? (
        <p role="status" className="mt-2 text-sm font-medium text-slate-900 dark:text-ink-100">
          The new birth date is saved.
        </p>
      ) : save.isError ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">
          {problemOf(save.error)}
        </p>
      ) : null}
    </section>
  );
}

/** One learner: the plan they pay for, their bills, and what they cost. */
export default function AdminUserPage() {
  const { userId = "" } = useParams();
  const navigate = useNavigate();
  const isOwner = useAuthStore((s) => s.user?.admin_role === "root_admin");
  const { data: user, isError, refetch } = useQuery({ queryKey: ["admin", "person", userId], queryFn: () => plansApi.person(userId) });
  const [open, setOpen] = useState<"plan" | "delete" | null>(null);
  const [bill, setBill] = useState<string | null>(null);

  const back = (
    <Link to="/admin/users" className="text-sm font-medium text-brand-700 underline dark:text-brand-300">
      All users
    </Link>
  );
  if (isError)
    return (
      <div className="space-y-3">
        {back}
        <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
          This user could not be loaded. Perhaps the account was deleted.
        </p>
      </div>
    );
  if (!user) return <Spinner />;
  const nothing = !SERVICES.some((s) => user.month[s.key]);
  const daily = user.plan.resets === "day";

  return (
    <div className="max-w-4xl space-y-5">
      {back}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-ink-100">{user.name || user.email}</h2>
          <p className={soft}>
            {user.email}
            <br />
            {user.is_admin ? "Admin" : user.level ? `Level ${user.level}` : "No level yet"}. Joined on {day(user.joined)}.{" "}
            {user.last_login ? `Last login on ${day(user.last_login)}.` : "Never logged in again."}
          </p>
        </div>
        {user.is_admin ? null : (
          <Button variant="danger" onClick={() => setOpen("delete")}>
            Delete this user
          </Button>
        )}
      </div>

      <section className={panel}>
        <h3 className={title}>Plan</h3>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <p className="text-slate-900 dark:text-ink-100">
            <b>{user.plan.name}</b>, {price(user.plan)}
            {user.plan.monthly_price_cents ? " a month" : ""}
          </p>
          <Button variant="secondary" onClick={() => setOpen("plan")}>
            Change plan
          </Button>
        </div>
        {user.wants ? (
          <p className="mt-3 rounded-lg bg-amber-100 px-4 py-2.5 text-sm font-medium text-amber-950">This learner is waiting for the {user.wants} plan.</p>
        ) : null}
      </section>

      <section className={panel}>
        <h3 className={title}>Use</h3>
        {nothing ? (
          <p className={`mt-1 ${soft}`}>This user has not used Lumi in the last 30 days.</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm text-slate-800 dark:text-ink-100">
              <thead>
                <tr className={soft}>
                  {["Service", "Today", "Last 30 days", `Limit for a ${daily ? "day" : "month"}`].map((name) => (
                    <th key={name} className="px-3 py-2 text-left font-medium">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SERVICES.map((s) => {
                  const limit = user.plan[s.limit];
                  const now = daily ? user.today[s.key] : user.month[s.key];
                  return (
                    <tr key={s.key}>
                      <th className={`${cell} font-medium`}>
                        {s.name} <span className="font-normal">({s.unit})</span>
                      </th>
                      <td className={cell}>{count(user.today[s.key])}</td>
                      <td className={cell}>{count(user.month[s.key])}</td>
                      <td className={cell}>
                        {limit === null ? "No limit" : count(limit)}
                        {limit && now >= limit ? <b> (all used)</b> : null}
                      </td>
                    </tr>
                  );
                })}
                <tr className="font-bold">
                  <th className={cell}>AI cost</th>
                  <td className={cell}>{dollars(allTokens(user.today))}</td>
                  <td className={cell}>{dollars(allTokens(user.month))}</td>
                  <td className={cell} />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isOwner && !user.is_admin ? <BirthDate userId={user.id} /> : null}

      <section className={panel}>
        <h3 className={title}>Bills</h3>
        {user.bills.length ? (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-sm text-slate-800 dark:text-ink-100">
              <tbody>
                {user.bills.map((b) => (
                  <tr key={b.id}>
                    <th className={`${cell} font-medium`}>{month(b.from)}</th>
                    <td className={cell}>{b.number}</td>
                    <td className={cell}>{b.plan}</td>
                    <td className={cell}>{formatCents(b.amount_cents, b.currency)}</td>
                    <td className={cell}>
                      <Badge tone={invoiceStatusTone(b.status, b.amount_cents)}>{invoiceStatusLabel(b.status, b.amount_cents)}</Badge>
                    </td>
                    <td className={cell}>
                      <Button variant="secondary" onClick={() => setBill(b.id)}>
                        Open
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={`mt-1 ${soft}`}>No bills yet. The first one comes after the first full month.</p>
        )}
      </section>

      <InvoicePreviewDialog invoiceId={bill} onClose={() => setBill(null)} onPaid={isOwner ? () => void refetch() : undefined} />
      <ManageSubscriptionDialog userId={open === "plan" ? user.id : null} userLabel={`${user.name} (${user.email})`} onClose={() => setOpen(null)} />
      {open === "delete" ? (
        <DeleteUserDialog user={user} onClose={() => setOpen(null)} onDeleted={() => navigate("/admin/users", { replace: true })} />
      ) : null}
    </div>
  );
}
