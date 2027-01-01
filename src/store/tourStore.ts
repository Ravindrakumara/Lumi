import { create } from "zustand";
import { persist } from "zustand/middleware";

interface TourState {
  /** Learners who have seen the app tour on this device. */
  seen: string[];
  /** Asked for again from Me. */
  again: boolean;
  open: () => void;
  close: (learner: string) => void;
}

export const useTourStore = create<TourState>()(
  persist(
    (set) => ({
      seen: [],
      again: false,
      open: () => set({ again: true }),
      close: (learner) => set((s) => ({ again: false, seen: [...new Set([...s.seen, learner])] })),
    }),
    { name: "lumi-tour", partialize: ({ seen }) => ({ seen }) }
  )
);
