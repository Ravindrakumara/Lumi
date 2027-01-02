import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../../api/authApi";
import PasswordInput from "../../components/atoms/PasswordInput";
import { useCaptcha } from "../../hooks/useCaptcha";
import { useAuthStore } from "../../store/authStore";
import { problemOf } from "../daily/parts";
import "../home/home.css";

/** /forgot asks for the email; /reset#token, from that email, takes the new password.
 * /welcome#token, from the sign up email, takes the first password. */
export default function NewPasswordPage() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const isNew = pathname === "/welcome";
  const token = isNew || pathname === "/reset" ? hash.slice(1) : "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");

  const captcha = useCaptcha(!token);
  const empty = token ? !password || !again : !email.trim();
  const notTheSame = Boolean(again) && again !== password;

  // A tick works once: the next try needs a new one.
  const ask = useMutation({ mutationFn: () => authApi.forgot(email.trim(), captcha.ticked), onError: captcha.again });
  const change = useMutation({
    mutationFn: async () => (isNew ? authApi.welcome(token, password) : authApi.reset(token, password)),
    onSuccess: (session) => {
      if (session) {
        useAuthStore.getState().setSession(session);
        navigate("/", { replace: true });
        return;
      }
      useAuthStore.getState().logout("Your new password is saved. Now log in with it.");
      navigate("/login", { replace: true });
    },
  });
  const work = token ? change : ask;
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!notTheSame) work.mutate();
  }

  return (
    <div className="au">
      <div className="au-words">
        <strong>Lumi</strong>
        <p>Speak English, one step at a time.</p>
      </div>
      <main className="au-card">
        {ask.isSuccess && !token ? (
          <>
            <h1>Look in your email</h1>
            <p className="mt-3" role="status">
              If <b className="break-all">{email.trim()}</b> has an account, we sent a link to it. The link works for 30 minutes. Look in
              your spam folder too.
            </p>
          </>
        ) : (
          <>
            <h1>{token ? (isNew ? "Choose your password" : "Choose a new password") : "Forgot your password?"}</h1>
            {token ? null : <p className="mt-2">Write your email. We send you a link to make a new password.</p>}
            <form onSubmit={submit}>
              {token ? (
                <>
                  <label className="au-field">
                    {isNew ? "Password" : "New password"}
                    <PasswordInput
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                    />
                    <small>Use 8 letters or numbers, or more. Never share your password. No email or message from Lumi ever asks for it.</small>
                  </label>
                  <label className="au-field">
                    The same password again
                    <PasswordInput
                      value={again}
                      onChange={(e) => setAgain(e.target.value)}
                      autoComplete="new-password"
                      aria-invalid={notTheSame}
                      required
                    />
                    {notTheSame ? <small role="status">The two passwords are not the same yet.</small> : null}
                  </label>
                </>
              ) : (
                <label className="au-field">
                  Email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                </label>
              )}
              {captcha.box}
              {work.isError ? (
                <p role="alert" className="au-error">
                  {problemOf(work.error)}
                </p>
              ) : null}
              <button type="submit" className="hm-go mb-4 mt-4 w-full" disabled={work.isPending || captcha.missing || empty || notTheSame}>
                {work.isPending ? "Please wait…" : token ? (isNew ? "Create my account" : "Save the new password") : "Send the link"}
              </button>
            </form>
            {change.isError ? (
              <p className="text-center">
                <Link to={isNew ? "/signup" : "/forgot"} className="hm-line" onClick={() => change.reset()}>
                  Get a new link
                </Link>
              </p>
            ) : null}
          </>
        )}
        <p className="mt-3 text-center">
          <Link to="/login" className="hm-line">
            Back to log in
          </Link>
        </p>
      </main>
    </div>
  );
}
