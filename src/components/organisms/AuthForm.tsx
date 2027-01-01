import { useState, type ReactNode } from "react";
import { useAutofilled } from "../../hooks/useAutofilled";
import Button, { type ButtonVariant } from "../atoms/Button";
import FormField from "../molecules/FormField";
import GoogleSignInButton from "./GoogleSignInButton";

interface AuthFormProps {
  title: string;
  tone?: ButtonVariant;
  onLogin: (values: { email: string; password: string }) => void;
  // Fired after a successful Google sign-in (the token is already stored -
  // see GoogleSignInButton). The page does its own post-login checks here,
  // same as after a password login.
  onOAuthSuccess?: () => void;
  onOAuthTotpRequired?: (pendingToken: string) => void;
  pending?: boolean;
  /** "I'm not a robot", after a few wrong passwords. */
  captcha?: ReactNode;
  waiting?: boolean;
  error?: string;
}

/** The admin login form. There is no sign-up here on purpose: an admin account
 * should never be self-service. Learners have LearnerLoginPage. */
export default function AuthForm({
  title,
  tone = "primary",
  onLogin,
  onOAuthSuccess,
  onOAuthTotpRequired,
  pending,
  captcha,
  waiting,
  error,
}: AuthFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [oauthError, setOauthError] = useState("");
  const { autofilled, onAnimationStart } = useAutofilled();
  const empty = !autofilled && (!email || !password);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onLogin({ email, password });
  }

  return (
    <form onSubmit={handleSubmit} onAnimationStart={onAnimationStart} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-lg dark:bg-ink-900">
      <h1 className="text-xl font-bold text-slate-900 dark:text-ink-100">{title}</h1>

      <FormField
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <FormField
        label="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />

      {captcha}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <Button type="submit" variant={tone} loading={pending} disabled={waiting || empty} className="w-full">
        Log in
      </Button>

      {onOAuthSuccess ? (
        <>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            or continue with
            <span className="h-px flex-1 bg-slate-200" />
          </div>
          {oauthError ? <p className="text-sm text-red-600">{oauthError}</p> : null}
          <GoogleSignInButton
            onSuccess={onOAuthSuccess}
            onError={setOauthError}
            onTotpRequired={onOAuthTotpRequired}
          />
        </>
      ) : null}
    </form>
  );
}
