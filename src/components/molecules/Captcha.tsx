import { useEffect, useRef, useState } from "react";

interface Recaptcha {
  render: (box: HTMLElement, options: Record<string, unknown>) => number;
}
declare global {
  interface Window {
    grecaptcha?: Recaptcha & { ready: (then: () => void) => void };
  }
}

let loading: Promise<Recaptcha> | null = null;

/** Google's script, loaded once and only on a page that needs it. */
function google(): Promise<Recaptcha> {
  loading ??= new Promise<Recaptcha>((done, failed) => {
    const script = document.createElement("script");
    script.src = "https://www.google.com/recaptcha/api.js?render=explicit&hl=en";
    script.onload = () => (window.grecaptcha ? window.grecaptcha.ready(() => done(window.grecaptcha!)) : failed());
    script.onerror = () => {
      script.remove();
      failed();
    };
    document.head.append(script);
  }).catch((problem) => {
    loading = null; // the next try loads it again
    throw problem;
  });
  return loading;
}

interface CaptchaProps {
  siteKey: string;
  /** An empty text when the tick is too old. */
  onTick: (ticked: string) => void;
}

/** "I'm not a robot". Google takes each tick once: give it a new `key` after every try. */
export default function Captcha({ siteKey, onTick }: CaptchaProps) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const tell = useRef(onTick);
  useEffect(() => {
    tell.current = onTick;
  });

  useEffect(() => {
    let gone = false;
    const place = box.current!;
    // A new element each time: Google does not draw twice in the same one.
    const inside = document.createElement("div");
    place.append(inside);
    google()
      .then((captcha) => {
        if (gone) return;
        captcha.render(inside, {
          sitekey: siteKey,
          size: place.clientWidth < 304 ? "compact" : "normal",
          callback: (ticked: string) => tell.current(ticked),
          "expired-callback": () => tell.current(""),
          "error-callback": () => setFailed(true),
        });
      })
      .catch(() => {
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
      inside.remove();
    };
  }, [siteKey]);

  return (
    <div className="my-4">
      <div ref={box} />
      {failed ? (
        <p role="alert" className="mt-2 text-sm font-bold text-red-700">
          The “I'm not a robot” check did not load. Check your internet and open this page again.
        </p>
      ) : null}
      <p className="mt-1 text-sm">This check is from Google. Google gets data about your browser.</p>
    </div>
  );
}
