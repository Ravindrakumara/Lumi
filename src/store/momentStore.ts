import { create } from "zustand";
import { persist } from "zustand/middleware";

/** What Lumi has already celebrated with one learner. */
export interface Celebrated {
  level: string;
  /** Titles of the achievements. */
  won: string[];
  /** The last finished day, such as "2026-12-29". */
  day: string;
  /** The last small step, such as "B1.2". */
  step?: string;
}

interface MomentState {
  learners: Record<string, Celebrated>;
  save: (learner: string, changes: Partial<Celebrated>) => void;
}

const NOTHING: Celebrated = { level: "", won: [], day: "" };

/** Kept on this device, so a success is celebrated once and not at every visit. */
export const useMomentStore = create<MomentState>()(
  persist(
    (set) => ({
      learners: {},
      save: (learner, changes) =>
        set((s) => ({ learners: { ...s.learners, [learner]: { ...(s.learners[learner] ?? NOTHING), ...changes } } })),
    }),
    { name: "lumi-moments" }
  )
);
