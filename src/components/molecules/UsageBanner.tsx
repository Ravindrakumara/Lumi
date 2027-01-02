import { Link } from "react-router-dom";
import type { ServiceUse, Subscription } from "../../types";
import { isLow, isUsedUp, left, messagesLeft } from "../../utils/plans";

/** Says it before the learner is stopped in the middle of a talk. */
function warning(s: ServiceUse, monthly: boolean): string {
  const again = `It starts again ${monthly ? "next month" : "tomorrow"}.`;
  if (s.key === "voice") return `Lumi can speak for ${left(s).replace(" left", " more")}. After that you can still read the answers. ${again}`;
  const n = messagesLeft(s);
  return `About ${n} ${n === 1 ? "message" : "messages"} left for today. ${again}`.replace(monthly ? " for today" : "\0", "");
}

/** What is left for talking, with the way to the plans page. */
export default function UsageBanner({ subscription }: { subscription: Subscription }) {
  const shown = subscription.services.filter((s) => s.key === "talk" || s.key === "voice");
  const low = shown.filter(isLow);
  return (
    <div
      className={`mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-[14px] ${
        shown.some(isUsedUp)
          ? "border-live-500/40 bg-live-500/10"
          : low.length
            ? "border-amber-500 bg-amber-100 text-amber-950"
            : "border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-900"
      }`}
    >
      <span className={`min-w-0 flex-1 ${low.length && !shown.some(isUsedUp) ? "" : "text-slate-700 dark:text-ink-100"}`} role={low.length ? "status" : undefined}>
        {low.length ? (
          low.map((s) => (
            <strong key={s.key} className="block">
              {warning(s, subscription.tier.resets === "month")}
            </strong>
          ))
        ) : (
          <>
            <strong>{subscription.tier.name} plan</strong>
            {shown.map((s) => ` · ${s.name}: ${left(s)}`)}
          </>
        )}
      </span>
      <Link to="/choose-plan" className="rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-bold text-white">
        {subscription.upgrade_requested ? "Plan change requested" : "View plans"}
      </Link>
    </div>
  );
}
