import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { isUsedUp, left } from "../../utils/plans";
import { subscriptionApi } from "../../api/subscriptionApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Card from "../../components/atoms/Card";
import PageHeader from "../../components/atoms/PageHeader";
import ProgressBar from "../../components/molecules/ProgressBar";
import ChangePassword from "./ChangePassword";
import MessageChoices from "./MessageChoices";
import VoiceSelector from "../../components/molecules/VoiceSelector";
import { LegalLinks } from "../legal/LegalPage";
import { ADS_FROM } from "../legal/version";
import { useCookieStore } from "../../store/cookieStore";
import { useMyProfile, useSaveProfile } from "../../hooks/useMyProfile";
import { type ColourMode, useSettingsStore } from "../../store/settingsStore";

const COLOURS: [ColourMode, string][] = [
  ["clock", "Follow the clock"],
  ["light", "Always light"],
  ["dark", "Always dark"],
];
const MUSIC: ["on" | "off", string][] = [
  ["on", "On"],
  ["off", "Off"],
];
const COOKIES: ["yes" | "no", string][] = [
  ["yes", "Yes"],
  ["no", "No"],
];
const GOALS: ["5" | "10" | "15", string][] = [
  ["5", "5 minutes"],
  ["10", "10 minutes"],
  ["15", "15 minutes"],
];
const CORRECTIONS: ["talk" | "card", string][] = [
  ["talk", "Say it in the talk"],
  ["card", "Only show the card"],
];
const WALKERS: ["girl" | "boy", string][] = [
  ["girl", "Girl"],
  ["boy", "Boy"],
];

function Choice<T extends string>({
  title,
  text,
  options,
  value,
  onChange,
}: {
  title: string;
  text: string;
  options: [T, string][];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-[15px] font-bold text-ink-900 dark:text-ink-100">{title}</legend>
      <p className="mb-3 mt-0.5 text-sm text-slate-600 dark:text-ink-400">{text}</p>
      <div className="flex flex-wrap gap-2">
        {options.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className={`min-h-11 rounded-full px-5 text-[15px] font-bold ${
              value === key
                ? "bg-brand-500 text-white"
                : "border border-slate-200 text-slate-700 hover:border-brand-500 dark:border-ink-700 dark:text-ink-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function SettingsPage() {
  const {
    colourMode,
    setColourMode,
    restMusic,
    setRestMusic,
    syncLessonLevelOwner,
  } = useSettingsStore();

  const { data: subscription } = useQuery({
    queryKey: ["subscription"],
    queryFn: subscriptionApi.getMine,
  });

  const { data: profile } = useMyProfile();
  const cookies = useCookieStore();

  // A choice shows at once, while it is still being saved.
  const save = useSaveProfile();
  const chosen = { ...profile, ...(save.isPending ? save.variables : null) };

  // Same reconciliation as LessonsPage - keeps the persisted level from
  // leaking in from a different account that logged in earlier in this
  // browser (see settingsStore.ts's syncLessonLevelOwner).
  useEffect(() => {
    if (profile) syncLessonLevelOwner(profile.user_id, profile.program.id);
  }, [profile, syncLessonLevelOwner]);

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader title="Settings" subtitle="Adjust how Lumi teaches you." />
      {save.isError ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          Your last change was not saved. Please try again.
        </p>
      ) : null}

      {subscription ? (
        <Card padding="lg">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-[15px] font-bold text-ink-900 dark:text-ink-100">Subscription</p>
            <span className="rounded-[10px] bg-slate-100 px-2.5 py-1 text-[11px] font-bold uppercase text-slate-500 dark:bg-ink-800 dark:text-ink-400">
              {subscription.tier.name}
            </span>
          </div>

          <div className="space-y-3.5">
            {subscription.services.map((s) => (
              <div key={s.key}>
                <div className="mb-1 flex justify-between text-sm text-slate-700 dark:text-ink-100">
                  <span>{s.name}</span>
                  <span className={isUsedUp(s) ? "font-bold" : ""}>{left(s)}</span>
                </div>
                {s.limit ? <ProgressBar value={s.used} max={s.limit} /> : null}
              </div>
            ))}
          </div>
          <Link to="/choose-plan" className="mt-3.5 inline-block text-sm font-bold text-brand-600 hover:underline dark:text-brand-300">
            See all plans
          </Link>

          <div className="mt-3.5 flex items-center justify-between">
            <p className="text-xs text-slate-400 dark:text-ink-400">{subscription.tier.resets === "day" ? "This starts again every day." : "This starts again every month."}</p>
            <Link to="/billing" className="text-[12.5px] font-semibold text-brand-500 hover:underline">
              View invoices &rarr;
            </Link>
          </div>
        </Card>
      ) : null}

      {profile?.cefr_level ? (
        <Card padding="lg">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-ink-100">English level</p>
              <p className="text-xs text-slate-500 dark:text-ink-400">
                From your adaptive assessment - retake it any time to track your progress.
              </p>
            </div>
            <Badge tone="brand">{profile.cefr_level}</Badge>
          </div>
          <Link to="/assessment" className="mt-3 inline-block">
            <Button variant="secondary">Retake assessment</Button>
          </Link>
        </Card>
      ) : null}

      <Card padding="lg">
        <Choice
          title="Your daily goal"
          text="How long you want to talk with Lumi each day. Your voice and Lumi's voice both count."
          options={GOALS}
          value={String(chosen.daily_talk_minutes ?? 5) as "5" | "10" | "15"}
          onChange={(minutes) => save.mutate({ daily_talk_minutes: Number(minutes) })}
        />
      </Card>

      <Card padding="lg">
        {subscription?.features.find((f) => f.key === "talk_corrections")?.open === false ? (
          <>
            <p className="text-[15px] font-bold text-ink-900 dark:text-ink-100">When you make a mistake</p>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-ink-400">
              Lumi shows the better sentence on a card under your words. In a bigger plan she also says it while you talk, and why.
            </p>
          </>
        ) : (
          <Choice
            title="When you make a mistake"
            text="Lumi can say the better sentence while you talk, and why. Or she only shows it on a card under your words."
            options={CORRECTIONS}
            value={chosen.corrections ?? "talk"}
            onChange={(corrections) => save.mutate({ corrections })}
          />
        )}
      </Card>

      <Card padding="lg">
        <MessageChoices profile={profile} />
      </Card>

      <Card padding="lg" className="space-y-6">
        <Choice
          title="Colours"
          text="Follow the clock: light in the day, dark in the evening."
          options={COLOURS}
          value={colourMode}
          onChange={setColourMode}
        />
        <Choice
          title="Soft music"
          text="It plays when you rest and stops when you study or talk."
          options={MUSIC}
          value={restMusic ? "on" : "off"}
          onChange={(choice) => setRestMusic(choice === "on")}
        />
        <Choice
          title="Your walker"
          text="Who walks up the mountain for you. If you change your gender in Profile, this changes too."
          options={WALKERS}
          value={chosen.walker ?? null}
          onChange={(walker) => save.mutate({ walker })}
        />
      </Card>

      <Card padding="lg">
        <VoiceSelector
          value={chosen.preferred_voice ?? ""}
          onChange={(voice) => save.mutate({ preferred_voice: voice })}
        />
      </Card>

      <Card padding="lg">
        <ChangePassword />
      </Card>

      <Card padding="lg">
        {(profile?.age ?? 0) >= ADS_FROM ? (
          <Choice
            title="Cookies of Google"
            text="They count visits and choose ads. Lumi works the same if you say no."
            options={COOKIES}
            value={cookies.answer}
            onChange={cookies.say}
          />
        ) : (
          <p className="text-[15px] font-bold text-ink-900 dark:text-ink-100">Your data and our rules</p>
        )}
        <p className="mt-4 text-sm text-slate-600 dark:text-ink-400">
          Read the <LegalLinks />.
        </p>
      </Card>
    </div>
  );
}
