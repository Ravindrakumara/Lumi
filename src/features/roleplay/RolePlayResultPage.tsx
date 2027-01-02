import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { rolePlayApi } from "../../api/rolePlayApi";
import Card from "../../components/atoms/Card";
import PageHeader from "../../components/atoms/PageHeader";
import Spinner from "../../components/atoms/Spinner";
import { problemOf } from "../../utils/problem";

const heading = "font-display text-[20px] font-extrabold text-ink-900 dark:text-ink-100";

/** What went well and what to practise, counted from the learner's own words. */
export default function RolePlayResultPage() {
  const { sessionId = "" } = useParams();
  const { data, error } = useQuery({
    queryKey: ["role-plays", sessionId],
    queryFn: () => rolePlayApi.feedback(sessionId),
    retry: false,
    refetchOnMount: "always",
  });
  const again = (
    <Link
      to="/role-play"
      className="inline-flex min-h-11 items-center rounded-full bg-brand-500 px-7 text-[16px] font-bold text-white transition hover:bg-brand-600"
    >
      Choose a situation
    </Link>
  );
  if (error) {
    return (
      <div className="mx-auto w-full max-w-[760px] space-y-4">
        <p role="alert" className="text-[17px]">
          {problemOf(error)}
        </p>
        {again}
      </div>
    );
  }
  if (!data) return <Spinner size={28} />;
  return (
    <div className="mx-auto w-full max-w-[760px] space-y-5 pb-6">
      <PageHeader title={data.title} subtitle={data.enough ? "This is how your role play went." : "This talk was very short."} />
      {data.enough ? null : (
        <p className="text-[17px]">Answer three times or more, and Lumi can tell you more about it.</p>
      )}
      {data.well.length ? (
        <Card padding="none" className="px-6 py-5">
          <h2 className={heading}>What went well</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[17px]">
            {data.well.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {data.best.length ? (
            <>
              <p className="mt-4 font-bold">{data.best.length === 1 ? "Your best sentence" : "Your best sentences"}</p>
              <ul className="mt-1 space-y-2 text-[17px]">
                {data.best.map((line, i) => (
                  <li key={i} className="rounded-2xl bg-road px-4 py-2.5 text-[#17303a]">
                    {line}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </Card>
      ) : null}
      {data.practise.length ? (
        <Card padding="none" className="px-6 py-5">
          <h2 className={heading}>Practise these</h2>
          <ul className="mt-2 divide-y divide-slate-200 text-[17px] dark:divide-ink-700">
            {data.practise.map((fix, i) => (
              <li key={i} className="py-3">
                <p className="text-slate-600 dark:text-ink-400">You said: {fix.said}</p>
                <p className="mt-0.5 font-bold text-ink-900 dark:text-ink-100">Better: {fix.better}</p>
                {fix.why ? <p className="mt-0.5">{fix.why}</p> : null}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[15px] text-slate-600 dark:text-ink-400">
            {data.more ? `And ${data.more} more. ` : ""}They all come back in “Remember”.
          </p>
        </Card>
      ) : null}
      {again}
    </div>
  );
}
