import { useQuery } from "@tanstack/react-query";
import { growthApi, type Growth } from "../../api/growthApi";
import ClosedFeature from "../../components/molecules/ClosedFeature";

const short = (day: string) => new Date(`${day}T12:00`).toLocaleDateString("en", { day: "numeric", month: "short" });
const some = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : null);

function weekText(week: Growth["weeks"][number]) {
  return [some(week.messages, "message", "messages"), some(week.answers, "answer", "answers"), some(week.sounds, "sound", "sounds")].filter(Boolean).join(", ");
}

/** The last eight weeks: the days, the tests and the hard sounds of this learner. */
export default function GrowthPanel() {
  const { data, isError } = useQuery({ queryKey: ["growth"], queryFn: growthApi.read });
  if (!data && !isError) return null;
  return (
    <section className="hm-panel">
      <h2>How you grow</h2>
      {!data ? (
        <p className="hm-soft">This could not be loaded. Please try again.</p>
      ) : data.closed ? (
        <div className="mt-3">
          <ClosedFeature text={data.closed} about="See your practice, your levels and your sounds over the last weeks." />
        </div>
      ) : data.empty ? (
        <p className="hm-soft mt-1">There is nothing here yet, and that is fine. Practise a little today, and your first day shows up.</p>
      ) : (
        <Numbers data={data} />
      )}
    </section>
  );
}

function Numbers({ data }: { data: Growth }) {
  const tested = data.skills.filter((s) => s.tests.length);
  const [before, now] = data.sounds.scores;
  // Weeks before the first practice say nothing.
  const first = data.weeks.findIndex((w) => w.days.some(Boolean));
  const weeks = first < 0 ? [] : data.weeks.slice(first);
  return (
    <>
      <p className="hm-soft">Only your own practice, from the last eight weeks.</p>
      {weeks.length ? (
        <>
          <h3 className="mt-4 font-bold">Days you practised</h3>
          <ul className="mt-2 space-y-2.5">
            {weeks.map((week) => {
              const days = week.days.filter(Boolean).length;
              return (
                <li key={week.from}>
                  <div className="flex items-center justify-between gap-3">
                    <span>{short(week.from)}</span>
                    <span className="flex gap-1.5" aria-hidden="true">
                      {week.days.map((done, i) => (
                        <i
                          key={i}
                          className="h-4 w-4 rounded-full"
                          style={done ? { background: "var(--hm-go)" } : { boxShadow: "inset 0 0 0 2px var(--hm-line)" }}
                        />
                      ))}
                    </span>
                    <b>
                      {days} {days === 1 ? "day" : "days"}
                    </b>
                  </div>
                  {weekText(week) ? <small className="hm-soft block">{weekText(week)}</small> : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <h3 className="mt-5 font-bold">Your level at each test</h3>
      {tested.length ? (
        <dl className="mt-1">
          {tested.map((skill) => (
            <div key={skill.key} className="py-1.5">
              <dt>{skill.name}</dt>
              <dd className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {skill.tests.map((test, i) => (
                  <span key={i} className="flex items-center gap-2">
                    {i ? <span aria-hidden="true">→</span> : null}
                    <span>
                      <b>{test.level}</b> <small className="hm-soft">{short(test.day)}</small>
                    </span>
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="hm-soft">No finished test yet.</p>
      )}

      <h3 className="mt-5 font-bold">Your sounds</h3>
      {now === null && before === null ? (
        <p className="hm-soft">Say a few more words aloud, and you see here which sounds get better.</p>
      ) : (
        <>
          <p>
            {before !== null && now !== null
              ? `Your usual score went from ${before} to ${now} of 100.`
              : `Your usual score ${now !== null ? "is" : "was"} ${now ?? before} of 100.`}
          </p>
          {data.sounds.hard.length ? (
            <>
              <p className="hm-soft mt-1">How often a sound was hard, in 10 recordings:</p>
              <ul className="mt-1">
                {data.sounds.hard.map(({ sound, before: was, now: is }) => (
                  <li key={sound} className="flex justify-between gap-4 py-0.5">
                    <b>/{sound}/</b>
                    <span>
                      {was !== null && is !== null ? `${was} before, ${is} now${is < was ? ". Better!" : ""}` : (is ?? was)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </>
      )}
    </>
  );
}
