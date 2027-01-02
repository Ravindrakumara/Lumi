import TestRecords from "./TestRecords";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState, type FormEvent } from "react";
import { adminLevelTestApi, type AgeGroup, type ItemKind, type ItemWords, type LevelTestItem, type LevelTestItems } from "../../api/adminLevelTestApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Input from "../../components/atoms/Input";
import Spinner from "../../components/atoms/Spinner";
import TextArea from "../../components/atoms/TextArea";
import { BANDS, BAND_NAMES } from "../../constants/cefr";

const KEY = ["admin", "level-test"];
const KINDS: Record<ItemKind, { name: string; words: string; help: string }> = {
  reading: { name: "Reading questions", words: "Text to read", help: "The learner reads the text and chooses one of three answers." },
  listening: { name: "Listening questions", words: "Words that Lumi says", help: "The learner hears the words and never sees them." },
  writing: { name: "Writing tasks", words: "Task", help: "One task for each level and age. A new one takes the place of the old one." },
  picture: { name: "Pictures to describe", words: "What is in the picture", help: "The learner sees the picture and never these words. Lumi uses them to see what the learner left out." },
  topic: { name: "Topics to talk alone", words: "What Lumi asks", help: "The learner talks for about one minute." },
  written_example: {
    name: "Marking examples, writing",
    words: "Example",
    help: "Lumi compares the learner's writing with one example of each level. Learners never see them.",
  },
  spoken_example: {
    name: "Marking examples, speaking",
    words: "Example",
    help: "Lumi compares the learner's spoken words with one example of each level. Learners never see them.",
  },
};
const GROUPS: Record<AgeGroup, string> = {
  child: "Children, 5 to 12",
  teen: "Teenagers, 13 to 17",
  adult: "Adults, from 18",
  general: "From 13, and without an age",
  everyone: "Everyone, also children",
};
const SELECT =
  "mt-1 block min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-slate-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100";
const LABEL = "block text-sm font-medium text-slate-700 dark:text-ink-100";
const SOFT = "text-sm text-slate-600 dark:text-ink-400";

const isQuestion = (kind: ItemKind) => kind === "reading" || kind === "listening";
const isTalk = (kind: ItemKind) => kind === "picture" || kind === "topic";
const isExample = (kind: ItemKind) => kind === "written_example" || kind === "spoken_example";

function useItems<T>(work: (value: T) => Promise<LevelTestItems>, after?: () => void) {
  const queryClient = useQueryClient();
  const mutation = useMutation<LevelTestItems, AxiosError<{ detail: unknown }>, T>({
    mutationFn: work,
    onSuccess: (items) => {
      queryClient.setQueryData(KEY, items);
      after?.();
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

export default function AdminLevelTestPage() {
  const [kind, setKind] = useState<ItemKind>("reading");
  const [chosenLevel, setLevel] = useState<string>(BANDS[0]);
  const level = isTalk(kind) ? BANDS[0] : chosenLevel; // one picture is for every level
  const [group, setGroup] = useState<AgeGroup | "all">("all");
  // The words of a new draft: empty, or a copy of another one.
  const [writing, setWriting] = useState<ItemWords | null>(null);
  const { data, isError } = useQuery({ queryKey: KEY, queryFn: adminLevelTestApi.list });
  const add = useItems((words: ItemWords) => adminLevelTestApi.add(kind, level, words), () => setWriting(null));

  const together = useItems((ids: number[]) => adminLevelTestApi.readyTogether(ids));

  const order = { draft: 0, ready: 1, off: 2 };
  const shown = (data?.items ?? [])
    .filter((item) => item.kind === kind && item.cefr_level === level && (group === "all" || item.age_group === group))
    .sort((a, b) => order[a.state] - order[b.state] || a.number - b.number);
  const ready = shown.filter((item) => item.state === "ready").length;
  const drafts = isExample(kind) ? [] : shown.filter((item) => item.state === "draft").map((item) => item.id);
  const groups = data?.groups[kind] ?? [];

  function open(words: ItemWords | null) {
    add.reset();
    setWriting(words);
  }

  return (
    <div className="max-w-5xl">
      <h2 className="text-xl font-bold text-slate-900 dark:text-ink-100">Level test</h2>
      <p className={`max-w-2xl ${SOFT}`}>
        A new text is a draft until you make it ready, so a teacher can read it first. What learners had is never changed
        or deleted: switch it off, or change a copy. A test that is open now keeps its own questions.
      </p>
      <div className="my-5 flex flex-wrap items-end gap-3">
        <label className={LABEL}>
          Part
          <select
            value={kind}
            className={SELECT}
            onChange={(e) => {
              setKind(e.target.value as ItemKind);
              setGroup("all");
              open(null);
            }}
          >
            {Object.entries(KINDS).map(([value, { name }]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {isTalk(kind) ? null : (
          <label className={LABEL}>
            Level
            <select
              value={level}
              className={SELECT}
              onChange={(e) => {
                setLevel(e.target.value);
                open(null);
              }}
            >
              {BANDS.map((band) => (
                <option key={band} value={band}>
                  {band} {BAND_NAMES[band]}
                </option>
              ))}
            </select>
          </label>
        )}
        {groups.length > 1 ? (
          <label className={LABEL}>
            For
            <select value={group} className={SELECT} onChange={(e) => setGroup(e.target.value as AgeGroup | "all")}>
              <option value="all">All ages</option>
              {groups.map((name) => (
                <option key={name} value={name}>
                  {GROUPS[name]}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <Button
          onClick={() =>
            open({
              text: "",
              question: kind === "picture" ? "Look at the picture. Tell me what you see and what the people are doing." : "",
              options: ["", "", ""],
              right_option: null,
              age_group: group !== "all" ? group : groups.includes("general") ? "general" : groups[0],
              picture: null,
            })
          }
        >
          Write a new one
        </Button>
      </div>
      <p className={`mb-4 ${SOFT}`}>
        {KINDS[kind].help}
        {data && isQuestion(kind) ? ` Learners get ${ready} at this level now; each level needs at least ${data.least}.` : ""}
      </p>
      {drafts.length > 1 ? (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            loading={together.isPending}
            onClick={() => confirm(`Did a teacher read all ${drafts.length} drafts on this page? Learners get them at once.`) && together.mutate(drafts)}
          >
            Make all {drafts.length} drafts ready
          </Button>
          <Problem>{together.problem}</Problem>
        </div>
      ) : null}
      {writing && data ? (
        <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
          <h3 className="mb-3 font-bold text-slate-900 dark:text-ink-100">New draft{isTalk(kind) ? "" : ` for ${level}`}</h3>
          <WordsForm
            kind={kind}
            words={writing}
            groups={groups}
            pictures={data.pictures}
            pending={add.isPending}
            problem={add.problem}
            onSave={(words) => add.mutate(words)}
            onCancel={() => open(null)}
          />
        </section>
      ) : null}
      {isError ? (
        <Problem>The level test could not be loaded. Please open this page again.</Problem>
      ) : !data ? (
        <Spinner />
      ) : (
        <ul className="space-y-4">
          {shown.map((item) => (
            <ItemCard key={item.id} item={item} groups={groups} pictures={data.pictures} onCopy={open} />
          ))}
        </ul>
      )}
      <TestRecords />
    </div>
  );
}

function wordsOf(item: LevelTestItem): ItemWords {
  return { text: item.text, question: item.question ?? "", options: item.options ?? [], right_option: item.right_option, age_group: item.age_group, picture: item.picture };
}

interface ItemCardProps {
  item: LevelTestItem;
  groups: AgeGroup[];
  pictures: string[];
  onCopy: (words: ItemWords) => void;
}

function ItemCard({ item, groups, pictures, onCopy }: ItemCardProps) {
  const [editing, setEditing] = useState(false);
  const change = useItems((words: ItemWords) => adminLevelTestApi.change(item.id, words), () => setEditing(false));
  const act = useItems((work: "check" | "ready" | "off" | "remove") => adminLevelTestApi[work](item.id));
  const doing = act.isPending ? act.variables : null;
  const mustCheck = isExample(item.kind) && !item.checked?.good && item.state !== "ready";

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {item.state === "draft" ? (
          <Badge tone="warning">Draft</Badge>
        ) : item.state === "ready" ? (
          <Badge tone="success">{isExample(item.kind) ? "Used for marking" : "Learners get it"}</Badge>
        ) : (
          <Badge>Off</Badge>
        )}
        <span className={SOFT}>
          Number {item.number + 1}
          {groups.length > 1 ? `. ${GROUPS[item.age_group]}` : ""}
        </span>
      </div>
      {editing ? (
        <WordsForm
          kind={item.kind}
          words={wordsOf(item)}
          groups={groups}
          pictures={pictures}
          pending={change.isPending}
          problem={change.problem}
          onSave={(words) => change.mutate(words)}
          onCancel={() => {
            change.reset();
            setEditing(false);
          }}
        />
      ) : (
        <>
          {item.picture ? <img src={`/level-test/${item.picture}`} alt="" className="mb-3 w-full max-w-md rounded-lg" /> : null}
          <p className="max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-slate-900 dark:text-ink-100">{item.text}</p>
          {item.kind === "writing" && item.options ? (
            <ul className="ml-5 mt-2 list-disc text-[15px] text-slate-700 dark:text-ink-300">
              {item.options.map((part) => (
                <li key={part}>{part}</li>
              ))}
            </ul>
          ) : null}
          {item.question ? (
            <>
              <p className="mt-2 font-bold text-slate-900 dark:text-ink-100">{item.question}</p>
              <ul className="mt-1 text-[15px] text-slate-700 dark:text-ink-300">
                {item.options?.map((option, i) => (
                  <li key={option} className={i === item.right_option ? "font-bold text-emerald-800 dark:text-emerald-300" : ""}>
                    {option}
                    {i === item.right_option ? " (right answer)" : ""}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {item.checked ? (
            <p role="status" className="mt-2 text-sm font-medium text-slate-700 dark:text-ink-300">
              Marking check: right level for {item.checked.after.right} of {item.checked.total} answers with this example,{" "}
              {item.checked.before.right} with the examples of today.{" "}
              {item.state !== "draft" ? "" : item.checked.good ? "You can make it ready." : "The marking gets worse, so please change the example."}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {item.state === "ready" ? (
              isQuestion(item.kind) || isTalk(item.kind) ? (
                <Button variant="secondary" loading={doing === "off"} onClick={() => act.mutate("off")}>
                  Switch off
                </Button>
              ) : null
            ) : mustCheck ? (
              item.state === "draft" ? (
                <Button disabled={act.isPending} onClick={() => act.mutate("check")}>
                  {doing === "check" ? "Checking, up to a minute…" : "Check the marking"}
                </Button>
              ) : null
            ) : (
              <Button loading={doing === "ready"} onClick={() => act.mutate("ready")}>
                {item.state === "off" ? "Use again" : "Make ready"}
              </Button>
            )}
            {item.state === "draft" ? (
              <>
                <Button variant="secondary" disabled={act.isPending} onClick={() => setEditing(true)}>
                  Edit
                </Button>
                <Button
                  variant="danger"
                  loading={doing === "remove"}
                  disabled={act.isPending}
                  onClick={() => confirm("Delete this draft?") && act.mutate("remove")}
                >
                  Delete
                </Button>
              </>
            ) : (
              <Button variant="secondary" onClick={() => onCopy(wordsOf(item))}>
                Copy and change
              </Button>
            )}
            <Problem>{act.problem}</Problem>
          </div>
        </>
      )}
    </li>
  );
}

interface WordsFormProps {
  kind: ItemKind;
  words: ItemWords;
  groups: AgeGroup[];
  pictures: string[];
  pending: boolean;
  problem: string;
  onSave: (words: ItemWords) => void;
  onCancel: () => void;
}

function WordsForm({ kind, words, groups, pictures, pending, problem, onSave, onCancel }: WordsFormProps) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const right = form.get("right");
    onSave({
      text: String(form.get("text")),
      question: String(form.get("question") ?? ""),
      options: isQuestion(kind)
        ? [0, 1, 2].map((i) => String(form.get(`option${i}`)))
        : kind === "writing"
          ? String(form.get("parts")).split("\n").map((part) => part.trim()).filter(Boolean)
          : [],
      right_option: right === null ? null : Number(right),
      age_group: (form.get("group") as AgeGroup | null) ?? words.age_group,
      picture: form.get("picture") as string | null,
    });
  }

  return (
    // A copy of another text starts the form again.
    <form key={words.text} onSubmit={save} className="grid gap-3">
      <label className={LABEL}>
        {KINDS[kind].words}
        <TextArea
          name="text"
          defaultValue={words.text}
          required
          maxLength={2000}
          rows={isExample(kind) ? 7 : 3}
          autoFocus
          className="mt-1 font-normal"
        />
        {isExample(kind) ? <span className={SOFT}>25 to 150 words, like a real answer at this level. Write your own words.</span> : null}
      </label>
      {groups.length > 1 ? (
        <label className={LABEL}>
          For
          <select name="group" defaultValue={words.age_group} className={SELECT}>
            {groups.map((name) => (
              <option key={name} value={name}>
                {GROUPS[name]}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {kind === "writing" ? (
        <label className={LABEL}>
          Parts of the task, one on each line, up to four
          <TextArea name="parts" defaultValue={words.options.filter(Boolean).join("\n")} required rows={4} className="mt-1 font-normal" />
          <span className={SOFT}>The learner sees them. Lumi checks that the text says something about each one.</span>
        </label>
      ) : null}
      {kind === "picture" ? (
        <>
          <label className={LABEL}>
            Picture
            <select name="picture" defaultValue={words.picture ?? pictures[0]} className={SELECT}>
              {pictures.map((name) => (
                <option key={name} value={name}>
                  {name.replace(".svg", "")}
                </option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            What Lumi asks
            <Input name="question" defaultValue={words.question} required maxLength={300} />
          </label>
        </>
      ) : null}
      {isQuestion(kind) ? (
        <>
          <label className={LABEL}>
            Question
            <Input name="question" defaultValue={words.question} required maxLength={300} />
          </label>
          <fieldset>
            <legend className={LABEL}>Three answers. Mark the right one.</legend>
            {[0, 1, 2].map((i) => (
              <div key={i} className="mt-2 flex items-center gap-3">
                <input
                  type="radio"
                  name="right"
                  value={i}
                  required
                  defaultChecked={words.right_option === i}
                  aria-label={`Answer ${i + 1} is right`}
                  className="h-5 w-5 shrink-0"
                />
                <Input name={`option${i}`} defaultValue={words.options[i]} required maxLength={200} aria-label={`Answer ${i + 1}`} />
              </div>
            ))}
          </fieldset>
        </>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" loading={pending}>
          Save the draft
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Problem>{problem}</Problem>
      </div>
    </form>
  );
}
