import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { adminInsightsApi, type SafetyRule, type Strictness } from "../../api/adminInsightsApi";
import Button from "../../components/atoms/Button";
import Card from "../../components/atoms/Card";
import Select from "../../components/atoms/Select";
import Spinner from "../../components/atoms/Spinner";
import TextArea from "../../components/atoms/TextArea";
import { problemOf } from "../../utils/problem";

const KEY = ["admin", "safety-rules"];
const HOW: { value: Strictness; label: string }[] = [
  { value: "strict", label: "Strict: only these topics" },
  { value: "moderate", label: "Medium" },
  { value: "standard", label: "Normal: for adults" },
];

const ages = ({ age_min, age_max }: SafetyRule) =>
  age_min !== null && age_max !== null ? `${age_min} to ${age_max} years` : age_min !== null ? `from ${age_min} years` : age_max !== null ? `up to ${age_max} years` : "";

/** What Lumi may talk about with each age. */
export default function SafetyRules() {
  const { data, isError } = useQuery({ queryKey: KEY, queryFn: adminInsightsApi.safetyRules });
  return (
    <Card>
      <p className="text-sm font-semibold text-slate-800 dark:text-ink-100">Safety rules for each age</p>
      <p className="mt-1 text-sm text-slate-600 dark:text-ink-400">
        A change counts from the next message. The check for dangerous words is always on, whatever you choose here.
      </p>
      {isError ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">
          The rules could not be loaded. Please open this page again.
        </p>
      ) : data ? (
        data.map((rule) => <Rule key={`${rule.tier_id}-${rule.version}`} rule={rule} />)
      ) : (
        <Spinner />
      )}
    </Card>
  );
}

function Rule({ rule }: { rule: SafetyRule }) {
  const queryClient = useQueryClient();
  const [topics, setTopics] = useState(rule.allowed_topics.join(", "));
  const [how, setHow] = useState<Strictness>(rule.filter_strictness);
  const save = useMutation({
    mutationFn: () =>
      adminInsightsApi.saveSafetyRule({
        tier_id: rule.tier_id,
        allowed_topics: topics.split(",").map((t) => t.trim()).filter(Boolean),
        filter_strictness: how,
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
  const changed = topics !== rule.allowed_topics.join(", ") || how !== rule.filter_strictness;
  return (
    <form
      className="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-ink-700"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <p className="text-sm font-bold text-slate-900 dark:text-ink-100">
        {rule.name} <span className="font-normal text-slate-600 dark:text-ink-400">{ages(rule)}</span>
      </p>
      <label className="block text-sm text-slate-700 dark:text-ink-300">
        Topics, with a comma between them
        <TextArea rows={2} value={topics} onChange={(e) => setTopics(e.target.value)} className="mt-1" />
      </label>
      <Select label="How strict" value={how} onChange={(value) => setHow(value as Strictness)} options={HOW} />
      {save.isError ? (
        <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
          {problemOf(save.error)}
        </p>
      ) : null}
      <Button type="submit" disabled={!changed} loading={save.isPending}>
        Save
      </Button>
    </form>
  );
}
