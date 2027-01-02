import { create } from "zustand";
import { persist } from "zustand/middleware";

interface CookieState {
  /** May Google count visits and show ads here? Null: not asked yet. */
  answer: "yes" | "no" | null;
  say: (answer: "yes" | "no") => void;
}

export const useCookieStore = create<CookieState>()(
  persist((set) => ({ answer: null, say: (answer) => set({ answer }) }), {
    name: "lumi-cookies",
    partialize: ({ answer }) => ({ answer }),
  })
);
