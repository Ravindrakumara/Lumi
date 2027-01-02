import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { subscriptionApi } from "../../api/subscriptionApi";
import Version from "../../components/atoms/Version";
import { useAuth } from "../../hooks/useAuth";
import { useTourStore } from "../../store/tourStore";
import { left } from "../../utils/plans";

const PAGES = [
  { to: "/profile", name: "My profile", text: "Name, age and why you learn" },
  { to: "/billing", name: "My bills", text: "See and download your bills" },
  { to: "/reports", name: "Reports", text: "Your results" },
  { to: "/settings", name: "Settings", text: "Voice, colours and your walker" },
];

export default function MePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const openTour = useTourStore((s) => s.open);
  const { data: subscription } = useQuery({ queryKey: ["subscription"], queryFn: subscriptionApi.getMine });

  return (
    <>
      <section className="hm-panel">
        <h2>{user?.name}</h2>
        <p className="hm-soft break-words">{user?.email}</p>
        {subscription ? (
          <>
            <p className="mt-4">
              <b>{subscription.tier.name} plan.</b>{" "}
              {subscription.trial_days_left ? `${subscription.trial_days_left} ${subscription.trial_days_left === 1 ? "day" : "days"} left, with everything open. ` : ""}What you have {subscription.tier.resets === "day" ? "today" : "this month"}:
            </p>
            <ul className="mb-4 mt-2">
              {subscription.services.map((s) => (
                <li key={s.key} className="flex justify-between gap-4 py-0.5">
                  <span>{s.name}</span>
                  <b>{left(s)}</b>
                </li>
              ))}
            </ul>
            <Link to="/choose-plan" className="hm-go">
              {subscription.upgrade_requested ? "Plan change requested" : "See plans"}
            </Link>
          </>
        ) : null}
      </section>
      <section className="hm-panel">
        <ul className="hm-list">
          <li>
            <button
              type="button"
              className="hm-item"
              onClick={() => {
                openTour();
                navigate("/");
              }}
            >
              <span>
                How Lumi works
                <small>See the tour of the app again</small>
              </span>
            </button>
          </li>
          {PAGES.map((page) => (
            <li key={page.to}>
              <Link to={page.to} className="hm-item">
                <span>
                  {page.name}
                  <small>{page.text}</small>
                </span>
              </Link>
            </li>
          ))}
          <li>
            <button type="button" className="hm-item" onClick={logout}>
              <span>Log out</span>
            </button>
          </li>
        </ul>
        <Version />
      </section>
    </>
  );
}
