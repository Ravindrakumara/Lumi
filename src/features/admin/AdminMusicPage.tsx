import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { musicApi, type DayPart, type Music } from "../../api/musicApi";
import Button from "../../components/atoms/Button";
import Select from "../../components/atoms/Select";
import Spinner from "../../components/atoms/Spinner";
import Switch from "../../components/molecules/Switch";
import { playTune, TUNES, type TuneKey } from "../music/tunes";

const TIMES: { key: DayPart; name: string; hours: string }[] = [
  { key: "morning", name: "Morning", hours: "5:00 to 11:00" },
  { key: "noon", name: "Noon", hours: "11:00 to 16:00" },
  { key: "evening", name: "Evening", hours: "16:00 to 20:00" },
  { key: "night", name: "Night", hours: "20:00 to 5:00" },
];
const KEY = ["music"];
const soft = "text-sm text-slate-600 dark:text-ink-400";
const strong = "font-bold text-slate-900 dark:text-ink-100";
const panel = "rounded-xl border border-slate-200 bg-white p-5 dark:border-ink-700 dark:bg-ink-900";

/** The owner chooses the soft music that learners hear when they rest. */
export default function AdminMusicPage() {
  const { data, isError } = useQuery({ queryKey: KEY, queryFn: musicApi.get });
  if (isError) return <p role="alert">The music could not be loaded. Please open this page again.</p>;
  return data ? <Form saved={data} /> : <Spinner />;
}

function Form({ saved }: { saved: Music }) {
  const queryClient = useQueryClient();
  const [music, setMusic] = useState(saved);
  const [playing, setPlaying] = useState<DayPart | null>(null);
  const quiet = useRef<(() => void) | null>(null);
  const save = useMutation({ mutationFn: musicApi.save, onSuccess: (now) => queryClient.setQueryData(KEY, now) });
  const changed = JSON.stringify(music) !== JSON.stringify(saved);

  const stop = () => {
    quiet.current?.();
    quiet.current = null;
    setPlaying(null);
  };
  useEffect(() => () => quiet.current?.(), []);
  function change(part: Partial<Music>) {
    stop();
    save.reset();
    setMusic({ ...music, ...part });
  }
  function listen(time: DayPart) {
    stop();
    if (playing === time) return;
    quiet.current = playTune(music[time], music.volume);
    setPlaying(time);
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-ink-100">Music</h2>
        <p className={soft}>
          Soft music plays when a learner rests. It stops when they touch the screen, study, or when the microphone is on.
        </p>
      </div>

      <section className={`${panel} space-y-5`}>
        <div className="flex items-center justify-between gap-4">
          <span className={strong}>Play music for learners</span>
          <Switch label="Play music for learners" checked={music.is_on} onChange={(is_on) => change({ is_on })} />
        </div>
        {TIMES.map(({ key, name, hours }) => (
          <div key={key} className="grid items-center gap-3 sm:grid-cols-[130px_minmax(0,1fr)_110px]">
            <div>
              <p className={strong}>{name}</p>
              <p className={soft}>{hours}</p>
            </div>
            <Select value={music[key]} onChange={(tune) => change({ [key]: tune as TuneKey })} options={TUNES} />
            <Button variant="secondary" onClick={() => listen(key)} disabled={music[key] === "none"} aria-label={`${playing === key ? "Stop" : "Listen to"} the ${name.toLowerCase()} music`}>
              {playing === key ? "Stop" : "Listen"}
            </Button>
          </div>
        ))}
      </section>

      <section className={`${panel} space-y-5`}>
        <label className="block">
          <span className={strong}>How loud: {music.volume}%</span>
          <input type="range" min={5} max={100} step={5} value={music.volume} onChange={(e) => change({ volume: Number(e.target.value) })} className="mt-2 block w-full" />
        </label>
        <label className="block">
          <span className={strong}>Start after {music.wait_seconds} seconds without a touch</span>
          <input type="range" min={10} max={300} step={10} value={music.wait_seconds} onChange={(e) => change({ wait_seconds: Number(e.target.value) })} className="mt-2 block w-full" />
        </label>
      </section>

      <div className="flex items-center gap-4">
        <Button onClick={() => save.mutate(music)} disabled={!changed || save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
        <p role="status" className={soft}>
          {save.isError ? "This was not saved. Please try again." : save.isSuccess && !changed ? "Saved. Learners hear it from their next visit." : ""}
        </p>
      </div>
    </div>
  );
}
