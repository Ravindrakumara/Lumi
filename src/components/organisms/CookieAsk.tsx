import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { profileApi } from "../../api/profileApi";
import { ADS_FROM } from "../../features/legal/version";
import "../../features/legal/legal.css";
import { useAuthStore } from "../../store/authStore";
import { useCookieStore } from "../../store/cookieStore";
import { countVisits, loaded, showAds, stopGoogle } from "../../utils/google";

/** Asks about cookies, and loads Google's visitor numbers and ads only when this
 * person may have them: after a yes, and never for a learner below 18. */
export default function CookieAsk() {
  const { answer, say } = useCookieStore();
  const { token, user, notice } = useAuthStore();
  const inAdmin = useLocation().pathname.startsWith("/admin");
  const learner = Boolean(token) && !user?.is_admin;
  const { data: profile } = useQuery({ queryKey: ["profile"], queryFn: profileApi.get, enabled: learner });

  const known = !learner || Boolean(profile);
  const adult = learner && Boolean(profile?.birth_date) && (profile?.age ?? 0) >= ADS_FROM;
  const mayAsk = !inAdmin && (adult || !token);
  const visits = answer === "yes" && mayAsk;
  const ads = answer === "yes" && mayAsk && adult;

  useEffect(() => {
    if (!known) return;
    if ((loaded.visits && !visits) || (loaded.ads && !ads)) {
      if (!notice) stopGoogle(); // The words about a login stay until they are read.
      return;
    }
    if (visits) countVisits();
    if (ads) showAds();
  }, [known, visits, ads, notice]);

  if (answer || !mayAsk) return null;
  return (
    <section className="ck" aria-label="Cookies">
      <p>
        <b>May Google use cookies here?</b> They count visits, and show ads to adults. The ads help to pay for Lumi. Lumi works the same if
        you say no.{" "}
        <a href="/privacy" target="_blank" rel="noopener">
          Read more
        </a>
      </p>
      <div>
        <button type="button" className="hm-go" onClick={() => say("no")}>
          No
        </button>
        <button type="button" className="hm-go" onClick={() => say("yes")}>
          Yes
        </button>
      </div>
    </section>
  );
}
