import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { useState, type InputHTMLAttributes } from "react";

/** A password field with an eye inside it: one press shows what was typed. */
export default function PasswordInput({ style, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  const Eye = shown ? EyeSlashIcon : EyeIcon;
  return (
    <span className="relative block">
      <input {...rest} type={shown ? "text" : "password"} style={{ ...style, paddingRight: 50 }} />
      <button
        type="button"
        aria-label={shown ? "Hide password" : "Show password"}
        title={shown ? "Hide password" : "Show password"}
        onClick={() => setShown(!shown)}
        className="password-eye absolute bottom-0 right-0 grid h-[38px] w-12 place-items-center rounded-lg text-slate-600 dark:text-ink-100"
      >
        <Eye className="h-6 w-6" aria-hidden />
      </button>
    </span>
  );
}
