import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_AGENT } from "../constants/agents";
import { adoptLegacyKey } from "./adoptLegacyKey";
import type { VoiceMode } from "../types";

/** "clock" follows the time of day; the others keep one look all day. */
export type ColourMode = "clock" | "light" | "dark";

interface SettingsState {
  voiceMode: VoiceMode;
  darkMode: boolean; // the admin console only; learners have colourMode
  colourMode: ColourMode;
  /** Soft music when the learner rests. */
  restMusic: boolean;
  agentName: string; // see constants/agents.ts - resolveAgent() guards stale values
  lessonLevel: string;
  // Which account's choice lessonLevel currently reflects. This store
  // persists to localStorage, which is scoped to the BROWSER, not the
  // account - without this, one user's chosen level leaked into whichever
  // account logged in next on the same browser/machine (see
  // syncLessonLevelOwner, called from LessonsPage/SettingsPage on profile
  // load - resets lessonLevel to that account's own recommended Program
  // whenever the owner doesn't match the logged-in user).
  lessonLevelOwnerId: string | null;

  setVoiceMode: (voiceMode: VoiceMode) => void;
  setDarkMode: (darkMode: boolean) => void;
  setColourMode: (colourMode: ColourMode) => void;
  setRestMusic: (restMusic: boolean) => void;
  setAgentName: (agentName: string) => void;
  setLessonLevel: (lessonLevel: string, ownerId?: string) => void;
  syncLessonLevelOwner: (ownerId: string, recommendedLevel: string) => void;
}

const SETTINGS_STORAGE_KEY = "lumi-settings";
adoptLegacyKey("rav-ai-settings", SETTINGS_STORAGE_KEY);

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      voiceMode: "auto",
      darkMode: false,
      colourMode: "clock",
      restMusic: true,
      agentName: DEFAULT_AGENT,
      lessonLevel: "",  // now a CEFR band ("" = all bands)
      lessonLevelOwnerId: null,

      setVoiceMode: (voiceMode) => set({ voiceMode }),
      setDarkMode: (darkMode) => set({ darkMode }),
      setColourMode: (colourMode) => set({ colourMode }),
      setRestMusic: (restMusic) => set({ restMusic }),
      setAgentName: (agentName) => set({ agentName }),
      setLessonLevel: (lessonLevel, ownerId) =>
        set((state) => ({ lessonLevel, lessonLevelOwnerId: ownerId ?? state.lessonLevelOwnerId })),
      syncLessonLevelOwner: (ownerId, recommendedLevel) =>
        set((state) =>
          state.lessonLevelOwnerId === ownerId ? {} : { lessonLevel: recommendedLevel, lessonLevelOwnerId: ownerId }
        ),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      // Someone who had chosen dark mode before keeps a dark screen.
      migrate: (saved) => {
        const old = saved as Partial<SettingsState>;
        return { ...old, colourMode: old.colourMode ?? (old.darkMode ? "dark" : "clock") } as SettingsState;
      },
    }
  )
);
