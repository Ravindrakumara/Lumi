import { useQuery } from "@tanstack/react-query";
import { adminInsightsApi } from "../../api/adminInsightsApi";

const STATUS: Record<string, string> = { completed: "Finished", in_progress: "Open", abandoned: "Stopped" };
const AGE: Record<string, string> = { t1: "Child", t2: "Teenager", t3: "Adult" };
const when = (value: string) => new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

/** The newest level test talks, without names and without what was said. */
export default function TestRecords() {
  const { data, isError } = useQuery({ queryKey: ["admin", "test-records"], queryFn: adminInsightsApi.testRecords });
  return (
    <details className="mt-6 rounded-xl border border-slate-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
      <summary className="cursor-pointer font-bold text-slate-900 dark:text-ink-100">The newest talks of the level test</summary>
      <p className="mt-1 text-sm text-slate-600 dark:text-ink-400">Up to 100. No names, and nothing that was said.</p>
      {isError ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">
          They could not be loaded. Please open this page again.
        </p>
      ) : data?.length ? (
        <div className="mt-2 max-h-96 overflow-auto">
          <table className="w-full min-w-[34rem] text-sm text-slate-800 dark:text-ink-100">
            <thead>
              <tr className="text-left text-slate-600 dark:text-ink-400">
                {["Started", "Rules for", "Turns", "State", "Level"].map((name) => (
                  <th key={name} className="py-1.5 pr-4 font-medium">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id} className="border-t border-slate-200 dark:border-ink-700">
                  <td className="py-1.5 pr-4">{when(t.started_at)}</td>
                  <td className="pr-4">{AGE[t.policy_tier_snapshot] ?? t.policy_tier_snapshot}</td>
                  <td className="pr-4">{t.turn_count}</td>
                  <td className="pr-4">{STATUS[t.status] ?? t.status}</td>
                  <td>{t.result_cefr_level ?? "None"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : data ? (
        <p className="mt-2 text-sm text-slate-600 dark:text-ink-400">Nobody has taken the test yet.</p>
      ) : null}
    </details>
  );
}
