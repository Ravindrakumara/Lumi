import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { authApi } from "../api/authApi";
import Captcha from "../components/molecules/Captcha";

/** The "I'm not a robot" box of one form. There is none when the server has no keys. */
export function useCaptcha(needed: boolean) {
  const { data, isPending } = useQuery({ queryKey: ["captcha"], queryFn: authApi.captcha, staleTime: Infinity });
  const [ticked, setTicked] = useState("");
  const [round, setRound] = useState(0);
  const siteKey = needed ? data?.site_key : null;

  return {
    ticked,
    /** The form waits for the tick, or until it is known if there is a box. */
    missing: needed && (isPending || (Boolean(siteKey) && !ticked)),
    /** After a try that failed: Google takes each tick once. */
    again: () => {
      setTicked("");
      setRound((n) => n + 1);
    },
    box: siteKey ? <Captcha key={round} siteKey={siteKey} onTick={setTicked} /> : null,
  };
}
