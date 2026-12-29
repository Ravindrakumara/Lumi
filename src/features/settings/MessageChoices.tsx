import Button from "../../components/atoms/Button";
import Switch from "../../components/molecules/Switch";
import { useSaveProfile } from "../../hooks/useMyProfile";
import { usePhoneMessages } from "../../hooks/usePhoneMessages";
import type { Profile } from "../../types";

const TIMES = Array.from({ length: 32 }, (_, i) => {
  const minutes = 6 * 60 + i * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${minutes % 60 ? "30" : "00"}`;
});

export default function MessageChoices({ profile }: { profile?: Profile }) {
  const save = useSaveProfile();
  const phone = usePhoneMessages();
  if (!profile) return null;
  const chosen = { ...profile, ...(save.isPending ? save.variables : null) };
  const isChild = profile.age ? profile.age < 13 : profile.program.id === "primary";
  const times = TIMES.includes(chosen.reminder_time) ? TIMES : [chosen.reminder_time, ...TIMES];
  const text = "text-sm text-slate-600 dark:text-ink-400";
  const strong = "text-[15px] font-bold text-ink-900 dark:text-ink-100";

  return (
    <section>
      <h3 className={strong}>Messages from Lumi</h3>
      <p className={`mt-0.5 ${text}`}>One happy message a day at most. No reminder on a day you have practised.</p>
      <div className="mt-4 space-y-4">
        {isChild ? null : (
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className={strong}>Email</p>
              <p className={text}>Your week, your month and your big steps.</p>
            </div>
            <Switch label="Email" checked={chosen.email_messages} onChange={(on) => save.mutate({ email_messages: on })} />
          </div>
        )}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className={strong}>Phone messages</p>
            <p className={text}>A short hello at your time, also when Lumi is closed.</p>
          </div>
          <Switch label="Phone messages" checked={chosen.phone_messages} onChange={(on) => save.mutate({ phone_messages: on })} />
        </div>
        {chosen.phone_messages && phone.ready ? <ThisPhone phone={phone} /> : null}
        <label className="flex items-center justify-between gap-4">
          <span className={strong}>My time</span>
          <select
            value={chosen.reminder_time}
            onChange={(e) => save.mutate({ reminder_time: e.target.value })}
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-[15px] text-slate-900 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-100"
          >
            {times.map((time) => (
              <option key={time}>{time}</option>
            ))}
          </select>
        </label>
      </div>
      {save.isError ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700 dark:text-red-300">
          This was not saved. Please try again.
        </p>
      ) : null}
    </section>
  );
}

/** Each phone or browser has to say yes by itself. */
export function ThisPhone({ phone }: { phone: ReturnType<typeof usePhoneMessages> }) {
  const text = "text-sm text-slate-700 dark:text-ink-100";
  if (!phone.can) return <p className={text}>On an iPhone, first add Lumi to your Home Screen. Then open it from there.</p>;
  if (phone.isOn) return <p className={text}>This phone or browser is ready for messages.</p>;
  if (phone.blocked) return <p className={text}>Your browser blocks messages from Lumi. You can allow them in the browser's site settings.</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button loading={phone.turnOn.isPending} onClick={() => phone.turnOn.mutate()}>
        Turn on for this phone or browser
      </Button>
      {phone.turnOn.isError ? (
        <p role="alert" className={text}>
          That did not work. Please allow messages when your browser asks.
        </p>
      ) : null}
    </div>
  );
}
