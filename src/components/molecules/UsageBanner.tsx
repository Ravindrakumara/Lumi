import { Link } from "react-router-dom";
import type { Subscription } from "../../types";

/** Always-visible line saying what is left today, with the way to the plans
 * page. Turns into a warning once either daily allowance is used up. */
export default function UsageBanner({ subscription }: { subscription: Subscription }) {
  const usage = subscription.usage_today;
  const voiceLeft = Math.max(0, Math.floor(usage.voice_minutes_limit - usage.voice_minutes_used));
  const chatLeft = Math.max(0, usage.chat_messages_limit - usage.chat_messages_used);
  const usedUp = usage.voice_minutes_used >= usage.voice_minutes_limit || chatLeft === 0;

  return (
    <div
      className={`mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-[12.5px] ${
        usedUp
          ? "border-live-500/40 bg-live-500/10"
          : "border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-900"
      }`}
    >
      <span className="text-slate-700 dark:text-ink-100">
        <strong>{subscription.tier.name} plan</strong> · today: {voiceLeft} voice min and {chatLeft} messages left
        {usedUp ? " · daily limit reached" : ""}
      </span>
      <Link to="/choose-plan" className="rounded-full bg-brand-600 px-3.5 py-1.5 text-xs font-bold text-white">
        {subscription.upgrade_requested ? "Upgrade requested" : "View plans"}
      </Link>
    </div>
  );
}
