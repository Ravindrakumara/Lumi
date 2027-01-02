import { create } from "zustand";
import type { Situation } from "../api/rolePlayApi";
import { useAuthStore } from "./authStore";

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  /** A better way to say it, only on the learner's own messages. */
  correction?: string | null;
}

export const GREETING: ChatMessage = {
  role: "assistant",
  text: "Hi! Ask me anything, or start a lesson from the menu.",
};

/** A fresh conversation id. Nothing is stored until the first message is
 * sent, so opening a new chat and abandoning it leaves no trace. */
export function newSessionId(): string {
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

interface ChatState {
  // Deliberately NOT persisted (unlike settingsStore) - conversation
  // history lives only for the current session, same as before this was
  // extracted from ChatWindow's local state. The point of pulling it out
  // here isn't durability, it's letting the Chat screen and the
  // dedicated Voice Mode screen (VoiceModePage.tsx) share one
  // conversation instead of each keeping its own, unrelated copy.
  messages: ChatMessage[];
  quotaExceeded: boolean;
  /** Which conversation is open. Sent with every message, so the server
   * stores the turn under the right history. */
  sessionId: string;
  /** The situation, while the open conversation is a role play. */
  scene: Situation | null;
  addMessage: (message: ChatMessage) => void;
  /** Puts the reply under the message it answers, with the correction beside that message. */
  addReply: (text: string, correction?: string | null) => void;
  setQuotaExceeded: (value: boolean) => void;
  /** Replace the open conversation with one loaded from the server. */
  openSession: (sessionId: string, messages: ChatMessage[], scene?: Situation) => void;
  /** Start an empty conversation under a new id. */
  startNewSession: () => string;
}

export const useChatStore = create<ChatState>()((set) => ({
  messages: [GREETING],
  quotaExceeded: false,
  // Never one fixed id: after a reload new words would join an old, hidden talk.
  sessionId: newSessionId(),
  scene: null,
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  addReply: (text, correction) =>
    set((state) => {
      const asked = state.messages.map((m) => m.role).lastIndexOf("user");
      return {
        messages: [
          ...state.messages.map((m, i) => (i === asked ? { ...m, correction } : m)),
          { role: "assistant", text },
        ],
      };
    }),
  setQuotaExceeded: (value) => set({ quotaExceeded: value }),
  openSession: (sessionId, messages, scene) =>
    // An empty history still shows the greeting, so a conversation never
    // opens as a blank panel with no explanation.
    set({ sessionId, scene: scene ?? null, messages: messages.length ? messages : [GREETING] }),
  startNewSession: () => {
    const sessionId = newSessionId();
    set({ sessionId, scene: null, quotaExceeded: false, messages: [GREETING] });
    return sessionId;
  },
}));

// Another person logs in on this computer: they never see the talk of the one before.
useAuthStore.subscribe((now, before) => {
  if (now.user?.id !== before.user?.id) useChatStore.getState().startNewSession();
});
