import { Link } from "react-router-dom";

/** A feature that this plan does not have: what it is, in the server's words, and the way to the plans. */
export default function ClosedFeature({ text, about }: { text: string; about: string }) {
  return (
    <div className="rounded-[20px] border-2 border-dashed border-brand-500 bg-brand-50 px-5 py-4 text-slate-800 dark:bg-ink-800 dark:text-ink-100">
      <p className="text-[16px] leading-snug">{about}</p>
      <p className="mt-1 text-[16px] font-bold leading-snug">{text}</p>
      <Link
        to="/choose-plan"
        className="mt-3 inline-flex min-h-11 items-center rounded-full bg-brand-500 px-6 text-[15px] font-bold text-white transition hover:bg-brand-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        See the plans
      </Link>
    </div>
  );
}
