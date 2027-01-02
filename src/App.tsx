import { useEffect } from "react";
import { useLocation, useRoutes } from "react-router-dom";
import CookieAsk from "./components/organisms/CookieAsk";
import LoginNotice from "./components/organisms/LoginNotice";
import { useDayTime } from "./hooks/useDayTime";
import { routes } from "./routes/routes";
import { useSettingsStore } from "./store/settingsStore";

export default function App() {
  const adminDark = useSettingsStore((s) => s.darkMode);
  const isAdmin = useLocation().pathname.startsWith("/admin");
  const time = useDayTime();

  // Learners get the colours of the time of day; the admin console keeps
  // its own plain light or dark look. See home.css for the colours.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", isAdmin ? adminDark : time.dark);
    if (isAdmin) delete root.dataset.time;
    else root.dataset.time = time.name;
  }, [isAdmin, adminDark, time.dark, time.name]);

  const page = useRoutes(routes);
  return (
    <>
      <LoginNotice />
      {page}
      <CookieAsk />
    </>
  );
}
