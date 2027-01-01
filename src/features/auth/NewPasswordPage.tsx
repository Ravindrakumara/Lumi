import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../../api/authApi";
import { useAuthStore } from "../../store/authStore";
import { problemOf } from "../daily/parts";
import "../home/home.css";

/** /forgot asks for the email; /reset#token, from that email, takes the new password. */
export default function NewPasswordPage() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const token = pathname === "/reset" ? hash.slice(1) : "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);

  const ask = useMutation({ mutationFn: () => authApi.forgot(email.trim()) });
  const change = useMutation({
    mutationFn: () => authApi.reset(token, password),
    onSuccess: (result) => {
      // An admin with a second check still has to do it.
      if ("totp_required" in result) return navigate("/admin/login", { replace: true });
      setSession(result);
      navigate(result.user.is_admin ? "/admin" : "/", { replace: true });
    },
  });
  const work = token ? change : ask;
  function submit(e: FormEvent) {
    e.preventDefault();
    work.mutate();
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
            <button type="button" className="hm-line mt-3" onClick={() => ask.reset()}>
              Use another email
            </button>
          </>
        ) : (
          <>
            <h1>{token ? "Choose a new password" : "Forgot your password?"}</h1>
            {token ? null : <p className="mt-2">Write your email. We send you a link to make a new password.</p>}
            <form onSubmit={submit}>
              {token ? (
                <>
                  <label className="au-field">
                    New password
                    <input
                      type={show ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={6}
                      maxLength={72}
                      required
                    />
                    <small>Use 6 letters or numbers, or more.</small>
                  </label>
                  <button type="button" className="hm-line" onClick={() => setShow(!show)}>
                    {show ? "Hide password" : "Show password"}
                  </button>
                </>
              ) : (
                <label className="au-field">
                  Email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                </label>
              )}
              {work.isError ? (
                <p role="alert" className="au-error">
                  {problemOf(work.error)}
                </p>
              ) : null}
              <button type="submit" className="hm-go mb-4 mt-4 w-full" disabled={work.isPending}>
                {work.isPending ? "Please wait…" : token ? "Save and log in" : "Send the link"}
              </button>
            </form>
            {change.isError ? (
              <p className="text-center">
                <Link to="/forgot" className="hm-line" onClick={() => change.reset()}>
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
