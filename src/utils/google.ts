/** Google's visitor numbers and ads. Nothing of them is in index.html: they load
 * only after a yes to cookies (components/organisms/CookieAsk.tsx). */
const VISITS = "G-R5RYVXMZTN";
const ADS = "ca-pub-2131038027406554";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export const loaded = { visits: false, ads: false };

function add(src: string, crossOrigin?: string) {
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  if (crossOrigin) script.crossOrigin = crossOrigin;
  document.head.append(script);
}

export function countVisits() {
  if (loaded.visits) return;
  loaded.visits = true;
  const layer = (window.dataLayer = window.dataLayer ?? []);
  // Google reads the `arguments` object itself, not a list.
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  }
  gtag("js", new Date());
  gtag("config", VISITS);
  add(`https://www.googletagmanager.com/gtag/js?id=${VISITS}`);
}

export function showAds() {
  if (loaded.ads) return;
  loaded.ads = true;
  add(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADS}`, "anonymous");
}

/** A script cannot be taken out of a page, so the page starts again without it. */
export function stopGoogle() {
  const host = location.hostname.split(".");
  const names = document.cookie.split("; ").map((c) => c.split("=")[0]).filter((name) => /^(_ga|__gads|__gpi|__eoi|_gcl)/.test(name));
  for (const name of names) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    for (let i = 0; i < host.length - 1; i++) document.cookie = `${name}=; Max-Age=0; path=/; domain=.${host.slice(i).join(".")}`;
  }
  location.reload();
}
