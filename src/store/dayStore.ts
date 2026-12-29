import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { StepKey } from "../api/practiceApi";

interface DayState {
  /** Whose day this is, and which: another learner or a new day starts clean. */
  owner: string;
  /** The step Lumi is leading the learner through now. */
  at: StepKey | null;
  skipped: StepKey[];
  goTo: (owner: string, at: StepKey | null) => void;
  skip: (owner: string, step: StepKey) => void;
}

const of = (state: DayState, owner: string) => (state.owner === owner ? state.skipped : []);

export const useDayStore = create<DayState>()(
  persist(
    (set) => ({
      owner: "",
      at: null,
      skipped: [],
      goTo: (owner, at) => set((s) => ({ owner, at, skipped: of(s, owner).filter((key) => key !== at) })),
      skip: (owner, step) => set((s) => ({ owner, skipped: [...new Set([...of(s, owner), step])] })),
    }),
    { name: "lumi-day", storage: createJSONStorage(() => sessionStorage) }
  )
);
