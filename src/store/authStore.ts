import { create } from "zustand";
import { persist } from "zustand/middleware";
import { adoptLegacyKey } from "./adoptLegacyKey";
import type { AuthResponse, User } from "../types";

interface AuthState {
  token: string | null;
  user: User | null;
  /** Words of the server about this login, shown by LoginNotice. */
  notice: string;
  isAuthenticated: () => boolean;
  role: () => "admin" | "learner";
  setSession: (session: AuthResponse) => void;
  /** The same person goes on with a new token. */
  setToken: (token: string) => void;
  logout: (notice?: string) => void;
  readNotice: () => void;
}

// Persisted to localStorage: only the token + the user object the server
// already returned - never anything else. Real data (progress, lessons,
// content) always comes from the server.
const AUTH_STORAGE_KEY = "lumi-auth";
adoptLegacyKey("rav-ai-auth", AUTH_STORAGE_KEY);

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      notice: "",

      isAuthenticated: () => Boolean(get().token),
      role: () => (get().user?.is_admin ? "admin" : "learner"),

      setSession: ({ token, user, notice = "" }) => set({ token, user, notice }),
      setToken: (token) => set({ token }),
      logout: (notice = "") => set({ token: null, user: null, notice }),
      readNotice: () => set({ notice: "" }),
    }),
    { name: AUTH_STORAGE_KEY, partialize: ({ token, user }) => ({ token, user }) }
  )
);

// One login for the whole browser: every tab follows when another tab logs in or out.
window.addEventListener("storage", (event) => {
  if (event.key === AUTH_STORAGE_KEY) void useAuthStore.persist.rehydrate();
});
