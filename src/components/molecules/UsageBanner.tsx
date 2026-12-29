import { Link } from "react-router-dom";
import type { Subscription } from "../../types";
import { isUsedUp, left } from "../../utils/plans";

/** What is left for talking, with the way to the plans page. */
export default function UsageBanner({ subscription }: { subscription: Subscription }) {
  const shown = subscription.services.filter((s) => s.key === "talk" || s.key === "voice");
  return (
    <div
      className={`mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-[12.5px] ${
        shown.some(isUsedUp)
          ? "border-live-500/40 bg-live-500/10"
          : "border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-900"
      }`}
    >
      <span className="text-slate-700 dark:text-ink-100">
        <strong>{subscription.tier.name} plan</strong>
        {shown.map((s) => ` · ${s.name}: ${left(s)}`)}
      </span>
      <Link to="/choose-plan" className="rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-bold text-white">
        {subscription.upgrade_requested ? "Upgrade requested" : "View plans"}
      </Link>
    </div>
  );
}
