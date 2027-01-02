import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Version from "../../components/atoms/Version";
import PasswordInput from "../../components/atoms/PasswordInput";
import GoogleSignInButton from "../../components/organisms/GoogleSignInButton";
import { useAuth, type AuthApiError } from "../../hooks/useAuth";
import { useAutofilled } from "../../hooks/useAutofilled";
import { useCaptcha } from "../../hooks/useCaptcha";
import { LegalLinks } from "../legal/LegalPage";
import "../home/home.css";

/** Log in at /login and sign up at /signup: one page, so typed text is kept
 * when a learner moves between the two. */
export default function LearnerLoginPage() {
  const navigate = useNavigate();
  const isNew = useLocation().pathname === "/signup";
  const { login, loginPending, loginError, register, registerPending, registerError } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [googleError, setGoogleError] = useState("");

  // On sign up always; on login after a few wrong passwords, when the server says so.
  const [robotCheck, setRobotCheck] = useState(false);
  const captcha = useCaptcha(isNew || robotCheck);

  const byEmail = isNew && captcha.joinByEmail;
  const [sent, setSent] = useState(false);

  const { autofilled, onAnimationStart } = useAutofilled();
  const empty = isNew ? !name.trim() || !email || (!byEmail && !password) : !autofilled && (!email || !password);

  const goHome = () => navigate("/", { replace: true });
  const pending = loginPending || registerPending;
  const failure = isNew ? registerError : loginError;
  // The server explains most problems itself, but not a lost connection.
  const detail = failure?.response?.data?.detail;
  const error = failure
    ? typeof detail === "string"
      ? detail
      : failure.response
        ? "Please check what you typed and try again."
        : "Lumi cannot be reached. Check your internet and try again."
    : googleError;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setGoogleError("");
    try {
      if (isNew) {
        const result = await register({ email, name: name.trim(), password: byEmail ? "" : password, captcha: captcha.ticked });
        if ("sent" in result) {
          setSent(true);
          return;
        }
      } else {
        const result = await login({ email, password, captcha: captcha.ticked });
        if ("totp_required" in result) {
          setGoogleError("This account needs one more check. Please use the admin login page.");
          return;
        }
      }
    } catch (problem) {
      const answer = (problem as AuthApiError).response;
      if (answer?.data?.captcha || answer?.status === 400) setRobotCheck(true);
      captcha.again();
      return; // shown above the button
    }
    goHome();
  }

  if (sent && isNew) {
    return (
      <div className="au">
        <div className="au-words">
          <strong>Lumi</strong>
          <p>Speak English, one step at a time.</p>
        </div>
        <main className="au-card">
          <h1>Look in your email</h1>
          <p className="mt-3" role="status">
            We sent an email to <b className="break-all">{email.trim()}</b>. Press the button in it to go on. Look in your spam folder too.
          </p>
          <p className="mt-3 text-center">
            <Link to="/login" className="hm-line" onClick={() => setSent(false)}>
              Back to log in
            </Link>
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="au">
      <div className="au-words">
        <strong>Lumi</strong>
        <p>Learn English with an AI mentor that adapts to you.</p>
      </div>

      <main className="au-card">
        <h1>{isNew ? "Create your account" : "Welcome back"}</h1>
        <p className="hm-soft mt-2">Chat, take lessons, track your progress and practise speaking, with a natural voice.</p>
        <form onSubmit={handleSubmit} onAnimationStart={onAnimationStart}>
          {isNew ? (
            <label className="au-field">
              Your name
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
            </label>
          ) : null}
          <label className="au-field">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>
          {byEmail ? null : (
            <label className="au-field">
              Password
              <PasswordInput
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isNew ? "new-password" : "current-password"}
                minLength={isNew ? 8 : undefined}
                required
              />
              {isNew ? <small>Use 8 letters or numbers, or more. Never share your password. No email or message from Lumi ever asks for it.</small> : null}
            </label>
          )}
          {byEmail ? <p className="mt-2 text-sm">We send you an email. You choose your password there.</p> : null}
          {isNew ? null : (
            <Link to="/forgot" className="hm-line">
              Forgot your password?
            </Link>
          )}

          {captcha.box}
          {error ? (
            <p role="alert" className="au-error">
              {error}
            </p>
          ) : null}

          <p className="mt-3 text-sm">
            {isNew ? "By signing up you agree to the " : "Read the "}
            <LegalLinks />.
          </p>
          <button type="submit" className="hm-go mb-4 mt-4 w-full" disabled={pending || captcha.missing || empty}>
            {pending ? "Please wait…" : isNew ? "Create account" : "Log in"}
          </button>
        </form>
        <GoogleSignInButton onSuccess={goHome} onError={setGoogleError} />
        <p className="mt-3 text-center">
          {isNew ? "Do you have an account? " : "Are you new here? "}
          <Link to={isNew ? "/login" : "/signup"} className="hm-line" onClick={() => setGoogleError("")}>
            {isNew ? "Log in" : "Create an account"}
          </Link>
        </p>
        <Version />
      </main>
    </div>
  );
}
