import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useState } from "react";
import { adminApi } from "../../api/adminApi";
import Button from "../../components/atoms/Button";
import Input from "../../components/atoms/Input";
import type { User } from "../../types";

interface DeleteUserDialogProps {
  user: Pick<User, "id" | "name" | "email">;
  onClose: () => void;
  onDeleted?: () => void;
}

/** Deletes a learner for ever. The email is typed, so a wrong row is never deleted by one click. */
export default function DeleteUserDialog({ user, onClose, onDeleted }: DeleteUserDialogProps) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const remove = useMutation<void, AxiosError<{ detail: unknown }>>({
    mutationFn: () => adminApi.deleteUser(user.id, email.trim()),
    onSuccess: () => {
      // Leave the page of this user first, so that it is not asked for again.
      onDeleted?.();
      queryClient.removeQueries({ queryKey: ["admin", "person", user.id] });
      queryClient.invalidateQueries({ queryKey: ["admin"] });
      onClose();
    },
  });
  const problem = remove.error?.response?.data?.detail;

  return (
    <Dialog open onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-ink-900">
          <DialogTitle className="text-lg font-bold text-slate-900 dark:text-ink-100">Delete {user.name} for ever?</DialogTitle>
          <p className="mt-2 text-sm text-slate-700 dark:text-ink-100">
            This deletes the account, conversations, progress, test results, plan and <b>bills</b> now. Nobody can bring them back. If you
            need the bills, save them first.
          </p>
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              remove.mutate();
            }}
          >
            <label className="block text-sm text-slate-700 dark:text-ink-100">
              To delete, type <b className="break-all">{user.email}</b>
              <Input className="mt-1" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {remove.isError ? (
              <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">
                {typeof problem === "string" ? problem : "The user was not deleted. Please try again."}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" disabled={email.trim() !== user.email} loading={remove.isPending}>
                Delete for ever
              </Button>
            </div>
          </form>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
