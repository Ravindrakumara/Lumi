import { useMutation, useQuery } from "@tanstack/react-query";
import { useOutletContext } from "react-router-dom";
import { rolePlayApi } from "../../api/rolePlayApi";
import PageHeader from "../../components/atoms/PageHeader";
import Spinner from "../../components/atoms/Spinner";
import ClosedFeature from "../../components/molecules/ClosedFeature";
import { useChatStore } from "../../store/chatStore";
import { problemOf } from "../../utils/problem";
import type { LearnerOutlet } from "../home/HomePage";

/** The situations. The talk itself is the same talk box as always. */
export default function RolePlayPage() {
  const { openTalk } = useOutletContext<LearnerOutlet>();
  const openSession = useChatStore((s) => s.openSession);
  const { data, isError, refetch } = useQuery({ queryKey: ["role-plays"], queryFn: rolePlayApi.list });
  const start = useMutation({
    mutationFn: rolePlayApi.start,
    onSuccess: (scene) => {
      openSession(scene.session_id, [{ role: "assistant", text: scene.first }], scene);
      openTalk();
    },
  });

  return (
    <div className="mx-auto w-full max-w-[900px] space-y-5 pb-6">
      <PageHeader title="Role play" subtitle="Lumi plays another person. Speak or write, and see at the end how it went." />
      {isError ? (
        <p role="alert" className="text-[16px]">
          The situations did not open.{" "}
          <button type="button" className="font-bold underline" onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : !data ? (
        <Spinner size={28} />
      ) : (
        <>
          {data.closed ? (
            <div>
              <ClosedFeature text={data.closed} about="Practise real situations with Lumi, such as these, and get feedback on your own sentences." />
            </div>
          ) : null}
          {start.isError ? (
            <p role="alert" className="text-[16px] font-bold text-red-700 dark:text-red-300">
              {problemOf(start.error)}
            </p>
          ) : null}
          <ul className="grid gap-4 sm:grid-cols-2">
            {data.situations.map((s) => (
              <li key={s.id} className="flex flex-col rounded-[24px] border border-slate-200 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
                <h2 className="font-display text-[21px] font-extrabold text-ink-900 dark:text-ink-100">{s.title}</h2>
                <p className="mt-1 flex-1 text-[16px] leading-snug text-slate-700 dark:text-ink-300">{s.about}</p>
                <p className="mt-2 text-[15px] text-slate-600 dark:text-ink-400">Lumi is: {s.who.toLowerCase()}</p>
                {data.closed ? null : (
                  <button
                    type="button"
                    disabled={start.isPending}
                    onClick={() => start.mutate(s.id)}
                    aria-label={`Start: ${s.title}`}
                    className="mt-4 min-h-11 self-start rounded-full bg-brand-500 px-6 text-[16px] font-bold text-white transition hover:bg-brand-600 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-60"
                  >
                    {start.isPending && start.variables === s.id ? "Opening…" : "Start"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
