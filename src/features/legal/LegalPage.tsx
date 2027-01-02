import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { TERMS_VERSION } from "./version";
import "../home/home.css";
import "./legal.css";

const DAY = new Date(`${TERMS_VERSION}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const Write = () => <a href="mailto:support@cyberleeway.com">support@cyberleeway.com</a>;

/** One sheet to read, open without a login. */
export default function LegalPage({ title, other, children }: { title: string; other: { to: string; name: string }; children: ReactNode }) {
  return (
    <div className="lg">
      <header>
        <Link to="/">Lumi</Link>
        <Link to={other.to}>{other.name}</Link>
      </header>
      <main>
        <h1>{title}</h1>
        <p className="lg-day">Last change: {DAY}</p>
        {children}
      </main>
    </div>
  );
}

/** Opens beside the form, so nothing that was typed is lost. */
export function LegalLinks() {
  return (
    <>
      <a href="/terms" target="_blank" rel="noopener" className="font-bold underline underline-offset-2">
        Terms
      </a>{" "}
      and the{" "}
      <a href="/privacy" target="_blank" rel="noopener" className="font-bold underline underline-offset-2">
        Privacy Policy
      </a>
    </>
  );
}
