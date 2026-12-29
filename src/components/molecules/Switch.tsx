import { Switch as HeadlessSwitch } from "@headlessui/react";

interface SwitchProps {
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}

export default function Switch({ label, checked, onChange, disabled }: SwitchProps) {
  return (
    <HeadlessSwitch
      aria-label={label}
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      className="group inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-slate-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-50 data-checked:bg-emerald-600 dark:bg-ink-400"
    >
      <span className="ml-1 size-5 rounded-full bg-white transition-transform group-data-checked:translate-x-5" />
    </HeadlessSwitch>
  );
}
