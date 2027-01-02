import { useQuery } from "@tanstack/react-query";
import { adminInsightsApi, type Analytics } from "../../api/adminInsightsApi";
import Spinner from "../../components/atoms/Spinner";

const panel = "rounded-xl border border-slate-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900";
const soft = "text-sm text-slate-600 dark:text-ink-400";
const strong = "font-bold text-slate-900 dark:text-ink-100";
const number = (n: number) => n.toLocaleString("en");
const date = (day: string) => new Date(`${day}T12:00`).toLocaleDateString("en", { day: "numeric", month: "short" });

/** A number with a bar behind it, so the biggest is seen at once. */
function Row({ name, value, most }: { name: string; value: number; most: number }) {
  return (
    <li className="grid grid-cols-[6rem_minmax(0,1fr)_3rem] items-center gap-3 py-1 text-sm text-slate-800 dark:text-ink-100">
      <span>{name}</span>
      <span className="h-3 rounded-full bg-slate-100 dark:bg-ink-800" aria-hidden="true">
        <i className="block h-3 rounded-full bg-brand-500" style={{ width: `${most ? (value / most) * 100 : 0}%` }} />
      </span>
      <b className="text-right tabular-nums">{number(value)}</b>
    </li>
  );
}

export default function AdminAnalyticsPage() {
  const { data, isError } = useQuery({ queryKey: ["admin", "analytics"], queryFn: adminInsightsApi.analytics });
  return (
    <div className="max-w-5xl space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-ink-100">Analytics</h2>
        <p className={soft}>All learners together. Only numbers: no names and nothing that a learner wrote.</p>
      </div>
      {isError ? (
        <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
          The numbers could not be loaded. Please open this page again.
        </p>
      ) : data ? (
        <Numbers data={data} />
      ) : (
        <Spinner />
      )}
    </div>
  );
}

function Numbers({ data }: { data: Analytics }) {
  const totals: [string, number][] = [
    ["Learners", data.learners],
    ["New in 30 days", data.new],
    ["Practised in 7 days", data.active_week],
    ["Practised in 30 days", data.active_month],
    ["Lessons finished", data.lessons_finished],
    ["Level tests finished", data.tests_finished],
    ["Recordings in 30 days", data.recordings],
  ];
  const levels = [...data.levels.map((l) => ({ name: l.level, value: l.learners })), { name: "Not tested", value: data.without_level }];
  const days = data.days.filter((d) => d.people).reverse();
  return (
    <>
      <dl className={`${panel} grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4`}>
        {totals.map(([name, value]) => (
          <div key={name}>
            <dt className={soft}>{name}</dt>
            <dd className={`text-2xl ${strong}`}>{number(value)}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={panel}>
          <h3 className={strong}>Learners at each level</h3>
          <ul className="mt-2">
            {levels.map((l) => (
              <Row key={l.name} {...l} most={Math.max(...levels.map((x) => x.value))} />
            ))}
          </ul>
        </section>
        <section className={panel}>
          <h3 className={strong}>Lessons that were finished the most</h3>
          {data.popular.length ? (
            <ol className="mt-2 divide-y divide-slate-200 text-sm text-slate-800 dark:divide-ink-700 dark:text-ink-100">
              {data.popular.map((l) => (
                <li key={l.title} className="flex justify-between gap-4 py-2">
                  <span>
                    {l.title} {l.level ? <span className={soft}>({l.level})</span> : null}
                  </span>
                  <b>{number(l.times)}</b>
                </li>
              ))}
            </ol>
          ) : (
            <p className={`mt-2 ${soft}`}>No lesson was finished yet.</p>
          )}
        </section>
      </div>
      <section className={`${panel} overflow-x-auto`}>
        <h3 className={strong}>Days with practice, in the last 30 days</h3>
        {days.length ? (
          <table className="mt-2 w-full text-sm text-slate-800 dark:text-ink-100">
            <thead>
              <tr className="text-left text-slate-600 dark:text-ink-400">
                {["Day", "Learners", "Messages", "Answers"].map((name) => (
                  <th key={name} className="py-1.5 pr-4 font-medium">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className="border-t border-slate-200 dark:border-ink-700">
                  <th scope="row" className="py-1.5 pr-4 text-left font-medium">
                    {date(d.day)}
                  </th>
                  <td className="pr-4 tabular-nums">{number(d.people)}</td>
                  <td className="pr-4 tabular-nums">{number(d.messages)}</td>
                  <td className="tabular-nums">{number(d.answers)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className={`mt-2 ${soft}`}>Nobody practised in these days.</p>
        )}
      </section>
    </>
  );
}
