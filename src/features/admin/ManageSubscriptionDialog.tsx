import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { subscriptionApi } from "../../api/subscriptionApi";
import Button from "../../components/atoms/Button";
import Select from "../../components/atoms/Select";
import Spinner from "../../components/atoms/Spinner";
import { problemOf } from "../../utils/problem";

interface ManageSubscriptionDialogProps {
  userId: string | null;
  userLabel: string;
  onClose: () => void;
}

export default function ManageSubscriptionDialog({ userId, userLabel, onClose }: ManageSubscriptionDialogProps) {
  const queryClient = useQueryClient();
  const [tierId, setTierId] = useState("free");

  const { data: subscription, isLoading } = useQuery({
    queryKey: ["admin", "subscription", userId],
    queryFn: () => subscriptionApi.adminGet(userId!),
    enabled: Boolean(userId),
  });

  const { data: open } = useQuery({ queryKey: ["subscription", "tiers"], queryFn: subscriptionApi.listTiers });
  // A learner may be on a plan that is hidden now.
  const plans = [...(open ?? []), ...(subscription && subscription.tier.id !== "trial" && !open?.some((t) => t.id === subscription.tier.id) ? [subscription.tier] : [])];

  useEffect(() => {
    if (subscription) setTierId(subscription.tier.id === "trial" ? "free" : subscription.tier.id);
  }, [subscription]);

  const updateMutation = useMutation({
    mutationFn: () => subscriptionApi.adminUpdate(userId!, { tier_id: tierId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      onClose();
    },
  });

  return (
    <Dialog open={userId !== null} onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl dark:bg-ink-900">
          <DialogTitle className="text-lg font-bold text-slate-900 dark:text-ink-100">
            Manage subscription
          </DialogTitle>
          <p className="mt-1 text-sm text-slate-500 dark:text-ink-400">{userLabel}</p>

          {isLoading ? (
            <div className="py-6">
              <Spinner />
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <Select label="Plan" value={tierId} onChange={setTierId} options={plans.map((t) => ({ value: t.id, label: t.name }))} />
              {subscription?.trial_days_left ? (
                <p className="text-sm text-slate-700 dark:text-ink-300">In the trial, {subscription.trial_days_left} days left. After it: Free.</p>
              ) : null}
              {subscription ? (
                <ul className="text-sm text-slate-600 dark:text-ink-400">
                  {subscription.services.map((s) => (
                    <li key={s.key}>
                      {s.name}: {s.used.toLocaleString("en")} of {s.limit === null ? "no limit" : s.limit.toLocaleString("en")} {s.unit}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          )}

          {updateMutation.isError ? (
            <p role="alert" className="mt-4 text-sm font-medium text-red-700 dark:text-red-300">
              {problemOf(updateMutation.error)}
            </p>
          ) : null}

          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={() => updateMutation.mutate()} loading={updateMutation.isPending}>
              Save
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
