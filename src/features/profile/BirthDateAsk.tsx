import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { useState } from "react";
import Button from "../../components/atoms/Button";
import BirthDateField from "../../components/molecules/BirthDateField";
import { useSaveProfile } from "../../hooks/useMyProfile";
import type { Profile } from "../../types";
import { problemOf } from "../../utils/problem";

/** Asked once of a learner who came before Lumi had birth dates. */
export default function BirthDateAsk({ profile }: { profile: Profile }) {
  const save = useSaveProfile();
  const [born, setBorn] = useState("");
  const later = () => save.mutate({ birth_date_asked: true });

  return (
    <Dialog open={profile.ask_birth_date} onClose={later} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex items-center justify-center p-4">
        <DialogPanel className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-ink-900">
          <DialogTitle className="text-xl font-bold text-slate-900 dark:text-ink-100">When were you born?</DialogTitle>
          <p className="my-3 text-base text-slate-700 dark:text-ink-300">
            Then your questions and the safety rules always fit your age. Only you can see your birth date.
          </p>
          <BirthDateField id="ask-birth" value="" onChange={setBorn} />
          {save.isError ? (
            <p role="alert" className="mt-3 text-sm font-bold text-red-700 dark:text-red-300">
              {problemOf(save.error)}
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={later} disabled={save.isPending}>
              Not now
            </Button>
            <Button onClick={() => save.mutate({ birth_date: born })} disabled={!born} loading={save.isPending}>
              Save
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
