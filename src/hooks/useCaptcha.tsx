import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { authApi } from "../api/authApi";
import Captcha from "../components/molecules/Captcha";

/** The "I'm not a robot" box of one form. There is none when the server has no keys. */
export function useCaptcha(needed: boolean) {
  const { data, isError, refetch } = useQuery({
    queryKey: ["captcha"],
    queryFn: authApi.captcha,
    staleTime: Infinity,
    // The server can be away for a moment: ask until it answers.
    refetchInterval: (query) => (query.state.data ? false : 3000),
  });
  const [ticked, setTicked] = useState("");
  const [round, setRound] = useState(0);
  const siteKey = needed ? data?.site_key : null;

  return {
    ticked,
    /** A new person gets an email and chooses the password there. */
    joinByEmail: data?.join_by_email ?? true,
    /** The form waits for the tick, or until it is known if there is a box. */
    missing: needed && (!data || (Boolean(siteKey) && !ticked)),
    /** After a try that failed: Google takes each tick once. */
    again: () => {
      setTicked("");
      setRound((n) => n + 1);
      if (!data?.site_key) void refetch(); // the server may want a tick now
    },
    box: siteKey ? (
      <Captcha key={round} siteKey={siteKey} onTick={setTicked} />
    ) : needed && !data && isError ? (
      <p role="status" className="my-4 text-sm font-bold">
        Lumi cannot be reached now. Please wait, we are trying again…
      </p>
    ) : null,
  };
}
