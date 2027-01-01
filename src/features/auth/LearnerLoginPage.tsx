import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PasswordInput from "../../components/atoms/PasswordInput";
import GoogleSignInButton from "../../components/organisms/GoogleSignInButton";
import { useAuth, type AuthApiError } from "../../hooks/useAuth";
import { useAutofilled } from "../../hooks/useAutofilled";
import { useCaptcha } from "../../hooks/useCaptcha";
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

  const { autofilled, onAnimationStart } = useAutofilled();
  const empty = isNew ? !name.trim() || !email || !password : !autofilled && (!email || !password);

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
        await register({ email, name: name.trim(), password, captcha: captcha.ticked });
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

  return (
    <div className="au">
      <div className="au-words">
        <strong>Lumi</strong>
        <p>Speak English, one step at a time.</p>
      </div>

      <main className="au-card">
        <h1>{isNew ? "Create your account" : "Welcome back"}</h1>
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
          <label className="au-field">
            Password
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isNew ? "new-password" : "current-password"}
              minLength={isNew ? 8 : undefined}
              required
            />
            {isNew ? <small>Use 8 letters or numbers, or more.</small> : null}
          </label>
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
      </main>
    </div>
  );
}
