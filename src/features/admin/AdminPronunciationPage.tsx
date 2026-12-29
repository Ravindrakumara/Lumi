import { SpeakerWaveIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState, type FormEvent } from "react";
import { adminPronunciationApi, type AdminLantern, type AdminRoad, type LanternWords } from "../../api/adminPronunciationApi";
import { LANTERNS, lanternsApi } from "../../api/lanternsApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Input from "../../components/atoms/Input";
import Spinner from "../../components/atoms/Spinner";
import { BANDS, BAND_NAMES } from "../../constants/cefr";

const KEY = ["admin", "pronunciation"];
const HOW = [
  "A sentence. Every sound is checked.",
  "One word, with [ ] around the sound: [th]ing",
  "One word, with [ ] around the ending: work[ed]",
  "A - between the parts, and [ ] around the strong one: ba-[na]-na",
  "A sentence, with [ ] around each strong word: I [want] some [tea].",
  "A short phrase that people say like one word: turn it off",
  "A short sentence. Choose if the voice goes up or down.",
];

/** Everything that changes a road answers with all the roads. */
function useRoads<T>(work: (value: T) => Promise<AdminRoad[]>, after?: (roads: AdminRoad[]) => void) {
  const queryClient = useQueryClient();
  const mutation = useMutation<AdminRoad[], AxiosError<{ detail: unknown }>, T>({
    mutationFn: work,
    onSuccess: (roads) => {
      queryClient.setQueryData(KEY, roads);
      after?.(roads);
    },
  });
  const detail = mutation.error?.response?.data?.detail;
  const problem = mutation.error ? (typeof detail === "string" ? detail : "This did not work. Please try again.") : "";
  return { ...mutation, problem };
}

function Problem({ children }: { children: string }) {
  return children ? (
    <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
      {children}
    </p>
  ) : null;
}

export default function AdminPronunciationPage() {
  const [level, setLevel] = useState<string>(BANDS[0]);
  const { data: roads, isError } = useQuery({ queryKey: KEY, queryFn: adminPronunciationApi.list });
  const write = useRoads(adminPronunciationApi.write);
  // Drafts first: they wait for somebody to read them.
  const shown = (roads ?? [])
    .filter((road) => road.level === level)
    .sort((a, b) => Number(b.is_draft) - Number(a.is_draft) || a.position - b.position);

  return (
    <div className="max-w-5xl">
      <h2 className="text-xl font-bold text-slate-900 dark:text-ink-100">Pronunciation</h2>
      <p className="max-w-2xl text-sm text-slate-600 dark:text-ink-400">
        A road is seven lanterns, one for each part. The language model writes a new road, and you read it, listen to it
        and publish it. Learners never see a draft.
      </p>
      <div className="my-5 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium text-slate-700 dark:text-ink-100">
          Level
          <select
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              write.reset();
            }}
            disabled={write.isPending}
            className="mt-1 block min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-slate-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
          >
            {BANDS.map((band) => (
              <option key={band} value={band}>
                {band} {BAND_NAMES[band]}
                {roads?.some((road) => road.level === band && road.is_draft) ? " (draft)" : ""}
              </option>
            ))}
          </select>
        </label>
        <Button disabled={write.isPending} onClick={() => write.mutate(level)}>
          {write.isPending ? "Writing and listening…" : `Write a new road for ${level}`}
        </Button>
        <p role="status" className="text-sm text-slate-600 dark:text-ink-400">
          {write.isPending ? "This takes about half a minute." : ""}
        </p>
        <Problem>{write.problem}</Problem>
      </div>
      {isError ? (
        <Problem>The roads could not be loaded. Please open this page again.</Problem>
      ) : !roads ? (
        <Spinner />
      ) : (
        <div className="space-y-6">
          {shown.map((road) => (
            <RoadCard key={`${road.level}-${road.position}`} road={road} />
          ))}
        </div>
      )}
    </div>
  );
}

function RoadCard({ road }: { road: AdminRoad }) {
  const visible = useRoads((show: boolean) => adminPronunciationApi.show(road, show));
  const remove = useRoads(() => adminPronunciationApi.remove(road));
  return (
    <section className="rounded-xl border border-slate-200 bg-white dark:border-ink-700 dark:bg-ink-900">
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-ink-700">
        <h3 className="font-bold text-slate-900 dark:text-ink-100">
          {road.level}, road {road.position}
        </h3>
        {road.is_draft ? <Badge tone="warning">Draft</Badge> : <Badge tone="success">Learners see it</Badge>}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Problem>{visible.problem || remove.problem}</Problem>
          {road.is_draft ? (
            <>
              <Button
                variant="danger"
                loading={remove.isPending}
                onClick={() => confirm("Delete this draft?") && remove.mutate(undefined)}
              >
                Delete
              </Button>
              <Button loading={visible.isPending} onClick={() => visible.mutate(true)}>
                Publish
              </Button>
            </>
          ) : (
            <Button variant="secondary" loading={visible.isPending} onClick={() => visible.mutate(false)}>
              Hide from learners
            </Button>
          )}
        </div>
      </header>
      <ol className="divide-y divide-slate-200 dark:divide-ink-700">
        {LANTERNS.map((name, i) => (
          <Lantern key={name} road={road} part={i + 1} item={road.items.find((item) => item.part === i + 1)} />
        ))}
      </ol>
    </section>
  );
}

function Lantern({ road, part, item }: { road: AdminRoad; part: number; item?: AdminLantern }) {
  const [editing, setEditing] = useState(false);
  const [silent, setSilent] = useState(false);
  const change = useRoads((words?: LanternWords) => adminPronunciationApi.change(road, part, words), () => setEditing(false));

  async function listen() {
    setSilent(false);
    try {
      const { audio } = await lanternsApi.sound(item!.id);
      await new Audio(`data:audio/mpeg;base64,${audio}`).play();
    } catch {
      setSilent(true);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const tip = String(form.get("tip") ?? "");
    change.mutate({
      written: String(form.get("written")),
      up: form.get("up") === "up",
      // An old tip can be wrong for new words, so Lumi writes it again unless it was changed.
      tip: tip === item?.tip ? "" : tip,
    });
  }

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="w-32 shrink-0 text-sm font-medium text-slate-600 dark:text-ink-400">{LANTERNS[part - 1]}</div>
        <div className="min-w-0 flex-1 basis-64">
          {item ? (
            <>
              <p className="text-lg text-slate-900 dark:text-ink-100">
                {item.pieces.map((piece, i) => (
                  <span key={i}>
                    {piece.mark ? <mark className="rounded bg-amber-200 px-0.5 font-bold text-slate-900">{piece.text}</mark> : piece.text}
                    {i === item.pieces.length - 1 ? "" : part === 4 ? "-" : part === 2 || part === 3 ? "" : " "}
                  </span>
                ))}
                {part === 7 ? <span className="text-sm text-slate-600 dark:text-ink-400"> (voice goes {item.up ? "up" : "down"})</span> : null}
              </p>
              <p className="text-sm text-slate-600 dark:text-ink-400">{item.tip}</p>
              {item.voice_passes ? null : (
                <p className="text-sm font-medium text-red-700 dark:text-red-300">
                  The checker does not understand this well, even with Lumi's voice. Choose other words.
                </p>
              )}
            </>
          ) : (
            <p className="text-slate-600 dark:text-ink-400">No good words yet. Write your own, or try again.</p>
          )}
          {silent ? <Problem>The sound did not play. Please try again.</Problem> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {item ? (
            <Button variant="secondary" onClick={listen} aria-label={`Listen to ${item.text}`}>
              <SpeakerWaveIcon className="h-5 w-5" aria-hidden="true" />
              Listen
            </Button>
          ) : null}
          {road.is_draft ? (
            <>
              <Button variant="secondary" disabled={change.isPending} onClick={() => setEditing(!editing)}>
                {editing ? "Cancel" : item ? "Edit" : "Write"}
              </Button>
              <Button variant="secondary" disabled={change.isPending} onClick={() => change.mutate(undefined)}>
                {change.isPending ? "Working…" : "New words"}
              </Button>
            </>
          ) : null}
        </div>
      </div>
      {editing ? (
        <form onSubmit={save} className="mt-3 grid gap-3 rounded-lg bg-slate-50 p-3 dark:bg-ink-800">
          <label className="text-sm font-medium text-slate-700 dark:text-ink-100">
            Words
            <Input name="written" defaultValue={item?.written} required maxLength={110} autoFocus />
            <span className="font-normal text-slate-600 dark:text-ink-400">{HOW[part - 1]}</span>
          </label>
          {part === 7 ? (
            <fieldset className="flex gap-5 text-sm text-slate-700 dark:text-ink-100">
              <legend className="sr-only">Voice at the end</legend>
              {["up", "down"].map((way) => (
                <label key={way} className="flex min-h-8 items-center gap-2">
                  <input type="radio" name="up" value={way} defaultChecked={(way === "up") === Boolean(item?.up)} />
                  Voice goes {way}
                </label>
              ))}
            </fieldset>
          ) : null}
          <label className="text-sm font-medium text-slate-700 dark:text-ink-100">
            Tip for the learner
            <Input name="tip" defaultValue={item?.tip} maxLength={140} />
            <span className="font-normal text-slate-600 dark:text-ink-400">Leave it as it is, and Lumi writes the right tip for new words.</span>
          </label>
          <div>
            <Button type="submit" disabled={change.isPending}>
              {change.isPending ? "Listening…" : "Save and check"}
            </Button>
          </div>
        </form>
      ) : null}
      <Problem>{change.problem}</Problem>
    </li>
  );
}
