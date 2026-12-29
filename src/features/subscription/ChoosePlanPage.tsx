import { CheckIcon } from "@heroicons/react/24/outline";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { subscriptionApi } from "../../api/subscriptionApi";
import Button from "../../components/atoms/Button";
import Card from "../../components/atoms/Card";
import Spinner from "../../components/atoms/Spinner";
import type { Tier } from "../../types";
import { price } from "../../utils/plans";

const LIMITS = [
  ["talk_tokens", "talk with Lumi"],
  ["lesson_tokens", "lesson help"],
  ["paper_tokens", "test papers"],
] as const;

/** Tokens mean nothing to a learner, so each plan is compared with the free one. */
function gives(tier: Tier, free: Tier): string[] {
  const each = tier.resets === "day" ? "a day" : "a month";
  const amount = (n: number | null, what: string) => (n === null ? `No limit on ${what}` : n ? `${n} ${what} ${each}` : null);
  const talks = LIMITS.map(([key, name]) => {
    const n = tier[key];
    if (n === null) return `No limit on ${name}`;
    if (n === 0) return null;
    const base = (free[key] ?? 0) * (free.resets === "day" && tier.resets === "month" ? 30 : 1);
    const times = base ? Math.floor(n / base) : 0;
    return times >= 2 ? `${times} times more ${name}` : `${name[0].toUpperCase()}${name.slice(1)}`;
  });
  return [...talks, amount(tier.voice_minutes, "minutes of Lumi's voice"), amount(tier.pronunciation_tries, "pronunciation tries")].filter(
    (line): line is string => Boolean(line),
  );
}

export default function ChoosePlanPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pendingTier, setPendingTier] = useState<string | null>(null);

  const { data: tiers, isLoading } = useQuery({
    queryKey: ["subscription", "tiers"],
    queryFn: subscriptionApi.listTiers,
  });

  const { data: subscription } = useQuery({
    queryKey: ["subscription"],
    queryFn: subscriptionApi.getMine,
  });

  const selectMutation = useMutation({
    mutationFn: (tierId: string) => subscriptionApi.selectPlan({ tier_id: tierId }),
    onSuccess: (saved, tierId) => {
      // Before navigating: LearnerLayout reads this cache, and the old
      // subscription there would send the learner straight back to this page.
      queryClient.setQueryData(["subscription"], saved);
      if (tierId === "free") {
        navigate("/", { replace: true });
      }
    },
    onSettled: () => setPendingTier(null),
  });

  function handleChoose(tierId: string) {
    setPendingTier(tierId);
    selectMutation.mutate(tierId);
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-ink-950">
        <Spinner size={28} />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-ink-950">
      <div className="w-full max-w-5xl space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-ink-100">Choose your plan</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-ink-400">
            Start free. You can ask for a bigger plan at any time.
          </p>
        </div>

        {/* Only once a plan exists - on first sign-up there is nowhere to go back to. */}
        {subscription?.plan_selected ? (
          <button
            type="button"
            onClick={() => navigate("/")}
            className="text-sm font-semibold text-slate-600 hover:underline dark:text-ink-400"
          >
            ← Back to Lumi
          </button>
        ) : null}

        <div className="grid gap-5 sm:grid-cols-[repeat(auto-fit,minmax(14rem,1fr))]">
          {(tiers || []).map((tier) => (
            <PlanCard
              key={tier.id}
              tier={tier}
              free={tiers!.find((t) => t.id === "free") ?? tier}
              current={Boolean(subscription?.plan_selected) && subscription?.tier.id === tier.id}
              requested={subscription?.requested_tier_id === tier.id}
              loading={pendingTier === tier.id && selectMutation.isPending}
              onChoose={() => handleChoose(tier.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function PlanCard({
  tier,
  free,
  current,
  requested,
  loading,
  onChoose,
}: {
  tier: Tier;
  free: Tier;
  current: boolean;
  requested: boolean;
  loading: boolean;
  onChoose: () => void;
}) {
  const isFree = tier.id === "free";
  const label = requested ? "You asked for this" : current ? "Your plan" : isFree ? "Continue with Free" : `Ask for ${tier.name}`;
  return (
    <Card padding="lg" className="flex flex-col">
      <p className="text-lg font-bold text-slate-900 dark:text-ink-100">{tier.name}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-ink-100">
        {price(tier)}
        {isFree ? null : <span className="text-sm font-normal text-slate-600 dark:text-ink-400"> a month</span>}
      </p>
      <ul className="mt-4 flex-1 space-y-2">
        {gives(tier, free).map((line) => (
          <li key={line} className="flex items-start gap-2 text-sm text-slate-700 dark:text-ink-100">
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-live-500" />
            {line}
          </li>
        ))}
      </ul>
      <Button onClick={onChoose} loading={loading} disabled={requested || current} className="mt-6 w-full">
        {label}
      </Button>
      {requested ? (
        <p className="mt-2 text-center text-sm text-slate-600 dark:text-ink-400">The Lumi team will check your request.</p>
      ) : null}
    </Card>
  );
}
