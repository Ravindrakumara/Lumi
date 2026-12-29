import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { musicApi, type DayPart } from "../../api/musicApi";
import { useSettingsStore } from "../../store/settingsStore";
import { playTune, wakeSound } from "./tunes";

export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 16) return "noon";
  return hour >= 16 && hour < 20 ? "evening" : "night";
}

const BUSY = ["pointerdown", "keydown", "wheel", "touchmove"] as const;

/** Soft music when the learner does nothing for a while. It stops at the next
 * touch. `resting` is false while they study or the microphone is on. */
export function useRestMusic(resting: boolean) {
  const wanted = useSettingsStore((s) => s.restMusic);
  const { data: music } = useQuery({ queryKey: ["music"], queryFn: musicApi.get, staleTime: 10 * 60_000 });
  const on = Boolean(resting && wanted && music?.is_on);

  useEffect(() => {
    if (!on || !music) return;
    let quiet: (() => void) | null = null;
    let timer = 0;
    const wait = () => {
      quiet?.();
      quiet = null;
      clearTimeout(timer);
      if (document.hidden) return;
      timer = window.setTimeout(() => {
        // Without a touch on this page the browser allows no sound yet.
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        quiet = playTune(music[dayPart(new Date().getHours())], music.volume);
      }, music.wait_seconds * 1000);
    };
    const touched = (e: Event) => {
      if (e.type === "pointerdown" || e.type === "keydown") wakeSound();
      wait();
    };
    wait();
    BUSY.forEach((name) => window.addEventListener(name, touched, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", wait);
    return () => {
      quiet?.();
      clearTimeout(timer);
      BUSY.forEach((name) => window.removeEventListener(name, touched, { capture: true }));
      document.removeEventListener("visibilitychange", wait);
    };
  }, [on, music]);
}
