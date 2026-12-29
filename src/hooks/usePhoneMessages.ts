import { useMutation, useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useState } from "react";
import { client } from "../api/client";
import { messagesApi } from "../api/messagesApi";
import { useAuthStore } from "../store/authStore";

// The address of this phone or browser, and whose it is.
const SAVED = "lumi-phone";
const saved = (): { token: string; user: string } | null => {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? "null");
  } catch {
    return null;
  }
};

// After logging out, this phone stops getting that person's messages.
useAuthStore.subscribe((now, before) => {
  const phone = saved();
  if (now.token || !before.token || !phone) return;
  localStorage.removeItem(SAVED);
  axios
    .delete(`${client.defaults.baseURL}/messages/device`, {
      data: { token: phone.token },
      headers: { Authorization: `Bearer ${before.token}` },
    })
    .catch(() => {});
});

/** Asks this phone or browser to show Lumi's messages. */
export function usePhoneMessages() {
  const user = useAuthStore((s) => s.user?.id);
  const { data: setup } = useQuery({ queryKey: ["phone-setup"], queryFn: messagesApi.phoneSetup });
  const can = "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
  const [phone, setPhone] = useState(saved);
  const turnOn = useMutation({
    mutationFn: async () => {
      if ((await Notification.requestPermission()) !== "granted") throw new Error("not allowed");
      const [{ getApps, initializeApp }, { getMessaging, getToken }] = await Promise.all([
        import("firebase/app"),
        import("firebase/messaging"),
      ]);
      const app = getApps()[0] ?? initializeApp(setup!.config!);
      await navigator.serviceWorker.register("/messages-sw.js");
      const token = await getToken(getMessaging(app), {
        vapidKey: setup!.key!,
        serviceWorkerRegistration: await navigator.serviceWorker.ready,
      });
      await messagesApi.addPhone(token);
      const mine = { token, user: String(user) };
      localStorage.setItem(SAVED, JSON.stringify(mine));
      setPhone(mine);
    },
  });
  return {
    ready: Boolean(setup?.ready),
    can,
    blocked: can && Notification.permission === "denied",
    isOn: can && Notification.permission === "granted" && phone?.user === String(user),
    turnOn,
  };
}
