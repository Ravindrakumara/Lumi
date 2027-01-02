import { useState, type FormEvent } from "react";
import BirthDateField from "../../components/molecules/BirthDateField";
import { useAuth } from "../../hooks/useAuth";
import { useSaveProfile } from "../../hooks/useMyProfile";
import type { Profile } from "../../types";
import { problemOf } from "../../utils/problem";
import "../home/home.css";
import { LegalLinks } from "./LegalPage";
import { PARENT_BELOW, TERMS_VERSION } from "./version";

function ageOn(born: string, today = new Date()): number {
  const [year, month, day] = born.split("-").map(Number);
  const before = today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day);
  return today.getFullYear() - year - (before ? 1 : 0);
}

/** The birth date, the agreement, and the yes of a parent for a child. There is
 * no way around it, and the server checks it too (app/agreement.py). */
export default function FirstThings({ profile, onDone }: { profile: Profile; onDone?: () => void }) {
  const save = useSaveProfile();
  const [born, setBorn] = useState(profile.birth_date ?? "");
  const [parent, setParent] = useState(false);
  const askBirth = !profile.onboarding_completed || profile.needs.includes("birth_date");
  const child = Boolean(born) && ageOn(born) < PARENT_BELOW;
  const ready = Boolean(born) && (!child || parent);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    save.mutate(
      { birth_date: askBirth ? born : undefined, agreed_terms: TERMS_VERSION, parent_agrees: child || undefined },
      { onSuccess: onDone }
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1>{askBirth ? "When were you born?" : child ? "Ask your parent" : "We have new rules"}</h1>
      {askBirth ? (
        <>
          <p>Please give your real birth date. Then your questions and the safety rules fit your age. Only you can see this date.</p>
          <BirthDateField id="first-birth" value={born} onChange={setBorn} />
        </>
      ) : null}
      {child ? (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-current p-4">
          <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={parent} onChange={(e) => setParent(e.target.checked)} />
          <span>
            <b>For a parent or guardian:</b> I am the parent or guardian of this child. I agree that the child uses Lumi, and that Lumi uses
            the child&apos;s data as the Privacy Policy says.
          </span>
        </label>
      ) : null}
      <p>
        By pressing the button you agree to the <LegalLinks />.
      </p>
      {save.isError ? (
        <p role="alert" className="au-error">
          {problemOf(save.error)}
        </p>
      ) : null}
      <button type="submit" className="hm-go" disabled={!ready || save.isPending}>
        {save.isPending ? "Please wait…" : "I agree"}
      </button>
    </form>
  );
}

/** In place of every page, for a learner from before, or after the texts changed. */
export function FirstThingsPage({ profile }: { profile: Profile }) {
  const { logout } = useAuth();
  return (
    <div className="au">
      <div className="au-words">
        <strong>Lumi</strong>
        <p>One short question before we go on.</p>
      </div>
      <main className="au-card first-things">
        <FirstThings profile={profile} />
        <button type="button" className="hm-line" onClick={() => logout()}>
          Log out
        </button>
      </main>
    </div>
  );
}
