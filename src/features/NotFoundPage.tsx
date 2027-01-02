import { Link } from "react-router-dom";

/** An address that Lumi does not have. */
export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center dark:bg-ink-950">
      <h1 className="font-display text-[32px] font-extrabold text-ink-900 dark:text-ink-100">This page is not here</h1>
      <p className="text-[17px] text-slate-700 dark:text-ink-300">The address may be wrong, or the page has moved.</p>
      <Link to="/" className="inline-flex min-h-12 items-center rounded-full bg-brand-500 px-7 text-[16px] font-bold text-white hover:bg-brand-600">
        Go to Lumi
      </Link>
    </main>
  );
}
