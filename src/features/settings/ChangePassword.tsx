import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { authApi } from "../../api/authApi";
import Button from "../../components/atoms/Button";
import Input from "../../components/atoms/Input";
import { useAuthStore } from "../../store/authStore";
import { problemOf } from "../daily/parts";

export default function ChangePassword() {
  const [old, setOld] = useState("");
  const [password, setPassword] = useState("");
  const change = useMutation({
    mutationFn: () => authApi.changePassword(old, password),
    onSuccess: ({ token }) => {
      useAuthStore.getState().setToken(token);
      setOld("");
      setPassword("");
    },
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    change.mutate();
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-[15px] font-bold text-ink-900 dark:text-ink-100">Change your password</p>
      <label className="block text-sm text-slate-700 dark:text-ink-100">
        Old password
        <Input type="password" className="mt-1" autoComplete="current-password" required value={old} onChange={(e) => setOld(e.target.value)} />
      </label>
      <label className="block text-sm text-slate-700 dark:text-ink-100">
        New password, 8 letters or numbers, or more
        <Input
          type="password"
          className="mt-1"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {change.isError ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          {problemOf(change.error)}
        </p>
      ) : null}
      {change.isSuccess ? (
        <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-950">
          Your new password is saved. Other devices are logged out.
        </p>
      ) : null}
      <Button type="submit" loading={change.isPending}>
        Save the new password
      </Button>
    </form>
  );
}
