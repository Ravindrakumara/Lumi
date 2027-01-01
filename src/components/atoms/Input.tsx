import type { InputHTMLAttributes } from "react";
import PasswordInput from "./PasswordInput";

export default function Input({ className = "", ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  const Field = rest.type === "password" ? PasswordInput : "input";
  return (
    <Field
      className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm
        focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-ink-700 dark:bg-ink-800 dark:text-ink-100
        ${className}`}
      {...rest}
    />
  );
}
