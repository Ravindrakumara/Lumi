import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { accountApi } from "../../api/accountApi";
import { myDataApi } from "../../api/myDataApi";
import { profileApi } from "../../api/profileApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Card from "../../components/atoms/Card";
import PageHeader from "../../components/atoms/PageHeader";
import Select from "../../components/atoms/Select";
import Spinner from "../../components/atoms/Spinner";
import ConfirmDialog from "../../components/organisms/ConfirmDialog";
import FormField from "../../components/molecules/FormField";
import PillMultiSelect from "../../components/molecules/PillMultiSelect";
import WhatWeSave from "../../components/molecules/WhatWeSave";
import VoiceSelector, { useVoices } from "../../components/molecules/VoiceSelector";
import { GENDER_OPTIONS, GOAL_OPTIONS, NATIVE_LANGUAGE_OPTIONS } from "../../constants/onboarding";
import { useAuth } from "../../hooks/useAuth";
import { useMyProfile, useSaveProfile } from "../../hooks/useMyProfile";
import type { Gender } from "../../types";

const MIN_AGE = 5;
const MAX_AGE = 120;

const ABOUT_FIELDS = [
  ["occupation", "Work or study"],
  ["interests", "Interests"],
  ["learning_aim", "Why you are learning"],
] as const;

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 py-2.5 text-sm last:border-0 dark:border-ink-800">
      <span className="text-slate-500 dark:text-ink-400">{label}</span>
      <span className="font-medium text-slate-900 dark:text-ink-100">{value}</span>
    </div>
  );
}

export default function ProfilePage() {
  const { user, logout } = useAuth();
  // Same queryKey LearnerLayout uses for the onboarding gate - shares the
  // cache, so opening this page costs no extra request in the common case.
  const { data: profile, isLoading } = useMyProfile();
  const voices = useVoices();
  const { data: programs } = useQuery({ queryKey: ["programs"], queryFn: profileApi.listPrograms });

  const [isEditing, setIsEditing] = useState(false);
  const [age, setAge] = useState("");
  const [nativeLanguage, setNativeLanguage] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [voice, setVoice] = useState("");
  const [programId, setProgramId] = useState("");
  const [goals, setGoals] = useState<string[]>([]);
  const [about, setAbout] = useState({ occupation: "", interests: "", learning_aim: "" });
  const [ageError, setAgeError] = useState("");

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletionScheduledAt, setDeletionScheduledAt] = useState<string | null>(null);

  function startEditing() {
    if (!profile) return;
    setAge(profile.age != null ? String(profile.age) : "");
    setNativeLanguage(profile.native_language || "");
    setGender(profile.gender ?? "");
    setVoice(profile.preferred_voice);
    setProgramId(profile.program.id);
    setGoals(profile.learning_goals);
    setAbout({
      occupation: profile.occupation || "",
      interests: profile.interests || "",
      learning_aim: profile.learning_aim || "",
    });
    setAgeError("");
    setIsEditing(true);
  }

  const saveMutation = useSaveProfile();
  const { data: notice } = useQuery({ queryKey: ["my-data", "notice"], queryFn: myDataApi.notice, staleTime: Infinity });
  const download = useMutation({ mutationFn: myDataApi.download });

  const deleteMutation = useMutation({
    mutationFn: accountApi.scheduleDeletion,
    onSuccess: (data) => {
      setDeleteDialogOpen(false);
      setDeletionScheduledAt(data.deletion_scheduled_at);
    },
  });

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (age) {
      const value = Number(age);
      if (!Number.isInteger(value) || value < MIN_AGE || value > MAX_AGE) {
        setAgeError(`Please enter an age between ${MIN_AGE} and ${MAX_AGE}.`);
        return;
      }
    }
    setAgeError("");
    saveMutation.mutate(
      {
        age: age ? Number(age) : undefined,
        gender: gender || undefined,
        native_language: nativeLanguage || undefined,
        preferred_voice: voice || undefined,
        program_id: programId || undefined,
        learning_goals: goals,
        ...about,
      },
      { onSuccess: () => setIsEditing(false) }
    );
  }

  if (isLoading) return <Spinner />;
  if (!profile) return null;

  const displayName = [profile.first_name, profile.last_name].filter(Boolean).join(" ") || user?.name;
  const programOptions = (programs || []).map((p) => ({ value: p.id, label: p.name }));

  if (deletionScheduledAt) {
    const when = new Date(deletionScheduledAt).toLocaleString();
    return (
      <div className="max-w-lg rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-500/20 dark:bg-red-500/10">
        <h2 className="mb-2 text-lg font-bold text-red-800 dark:text-red-400">Account scheduled for deletion</h2>
        <p className="mb-4 text-sm text-red-700 dark:text-red-300">
          Your account will be permanently deleted on <strong>{when}</strong>. Log back in any time before
          then to cancel this automatically.
        </p>
        <Button variant="danger" onClick={logout}>
          Log out now
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader
        title="Your profile"
        subtitle="Your details, goals, and learning totals."
        action={isEditing ? null : <Button onClick={startEditing}>Edit</Button>}
      />

      {isEditing ? (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-ink-700 dark:bg-ink-900 dark:shadow-none"
        >
          <FormField
            label="Age"
            type="number"
            min={MIN_AGE}
            max={MAX_AGE}
            value={age}
            onChange={(e) => {
              setAge(e.target.value);
              if (ageError) setAgeError("");
            }}
            error={ageError}
          />
          <Select
            label="Gender"
            value={gender}
            onChange={(value) => setGender(value as Gender | "")}
            options={gender ? GENDER_OPTIONS : [{ value: "", label: "Select..." }, ...GENDER_OPTIONS]}
          />
          <Select
            label="Native language"
            value={nativeLanguage}
            onChange={setNativeLanguage}
            options={[{ value: "", label: "Select..." }, ...NATIVE_LANGUAGE_OPTIONS]}
          />
          <VoiceSelector value={voice} onChange={setVoice} />
          {programOptions.length ? (
            <Select label="Program" value={programId} onChange={setProgramId} options={programOptions} />
          ) : null}
          {ABOUT_FIELDS.map(([key, label]) => (
            <FormField
              key={key}
              label={label}
              maxLength={120}
              value={about[key]}
              onChange={(e) => setAbout((previous) => ({ ...previous, [key]: e.target.value }))}
            />
          ))}
          <div>
            <span className="mb-1 block text-sm font-medium text-slate-700 dark:text-ink-100">
              Learning goals
            </span>
            <PillMultiSelect options={GOAL_OPTIONS} value={goals} onChange={setGoals} />
          </div>
          {saveMutation.isError ? (
            <p role="alert" className="text-sm font-bold text-red-600 dark:text-red-300">
              Your changes were not saved. Please try again.
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsEditing(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              Save
            </Button>
          </div>
        </form>
      ) : (
        <>
          <Card>
            <InfoRow label="Name" value={displayName || "—"} />
            <InfoRow label="Email" value={user?.email || "—"} />
            <InfoRow label="Age" value={profile.age != null ? String(profile.age) : "Not set"} />
            <InfoRow
              label="Gender"
              value={GENDER_OPTIONS.find((option) => option.value === profile.gender)?.label ?? "Not set"}
            />
            <InfoRow label="Native language" value={profile.native_language || "Not set"} />
            <InfoRow label="Program" value={`${profile.program.name} — ${profile.program.goal}`} />
            <InfoRow
              label="Lumi's voice"
              value={voices.find((option) => option.value === profile.preferred_voice)?.label ?? "—"}
            />
          </Card>

          <Card>
            <p className="mb-1 text-sm font-semibold text-slate-800 dark:text-ink-100">What Lumi knows about you</p>
            <p className="mb-2 text-xs text-slate-500 dark:text-ink-400">
              Picked up from your chats to make practice fit your life. Use Edit to change or clear it.
            </p>
            {ABOUT_FIELDS.map(([key, label]) => (
              <InfoRow key={key} label={label} value={profile[key] || "Not known yet"} />
            ))}
          </Card>

          <Card>
            <p className="mb-3 text-sm font-semibold text-slate-800 dark:text-ink-100">Learning goals</p>
            {profile.learning_goals.length ? (
              <div className="flex flex-wrap gap-2">
                {profile.learning_goals.map((goal) => (
                  <Badge key={goal} tone="brand">
                    {goal}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400 dark:text-ink-400">No goals set yet.</p>
            )}
          </Card>

          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ["Exercises", profile.total_exercises_completed],
                ["Sessions", profile.total_sessions],
                ["Hours", profile.total_learning_hours.toFixed(1)],
              ] as [string, string | number][]
            ).map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-center dark:border-ink-700 dark:bg-ink-900"
              >
                <p className="font-display text-[22px] font-extrabold text-ink-900 dark:text-ink-100">{value}</p>
                <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-ink-400">
                  {label}
                </p>
              </div>
            ))}
          </div>

          <Card>
            <p className="mb-3 text-sm font-semibold text-slate-800 dark:text-ink-100">Your data</p>
            <div className="mb-4 text-slate-700 dark:text-ink-100">{notice ? <WhatWeSave keepDays={notice.keep_days} /> : null}</div>
            <Button variant="secondary" loading={download.isPending} onClick={() => download.mutate()}>
              Download my data
            </Button>
            {download.isError ? (
              <p role="alert" className="mt-2 text-sm font-bold text-red-600 dark:text-red-300">
                The download did not work. Please try again.
              </p>
            ) : null}
          </Card>

          <div className="rounded-xl border border-red-200 bg-red-50/50 p-4 dark:border-red-500/20 dark:bg-red-500/5">
            <p className="mb-1 text-sm font-semibold text-red-800 dark:text-red-400">Danger zone</p>
            <p className="mb-3 text-xs text-red-600 dark:text-red-300">
              Deletes your login, profile, and all learning history. There's a 24-hour grace period -
              logging back in cancels it.
            </p>
            <Button variant="danger" onClick={() => setDeleteDialogOpen(true)}>
              Delete account
            </Button>
          </div>
        </>
      )}

      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
        title="Delete your account?"
        confirmLabel="Delete account"
        confirmPending={deleteMutation.isPending}
      >
        This schedules your account for permanent deletion in 24 hours - your login, profile, and all
        learning history will be gone. Logging back in before then cancels it.
      </ConfirmDialog>
    </div>
  );
}
