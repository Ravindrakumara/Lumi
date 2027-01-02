import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { securityApi } from "../../api/securityApi";
import { totpApi } from "../../api/totpApi";
import Badge from "../../components/atoms/Badge";
import Button from "../../components/atoms/Button";
import Card from "../../components/atoms/Card";
import Spinner from "../../components/atoms/Spinner";
import TotpCodeForm from "../../components/molecules/TotpCodeForm";
import { useAuthStore } from "../../store/authStore";
import SafetyRules from "./SafetyRules";
import type { TotpSetupResponse } from "../../types";

const when = (value: string) => new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

type ApiError = AxiosError<{ detail: string }>;

export default function AdminSecurityPage() {
  const queryClient = useQueryClient();
  const role = useAuthStore((s) => s.user?.admin_role);
  const isOwner = role === "root_admin";
  const [enrollment, setEnrollment] = useState<TotpSetupResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [showDisableForm, setShowDisableForm] = useState(false);

  const { data: status, isLoading } = useQuery({ queryKey: ["admin", "totp", "status"], queryFn: totpApi.status });

  const setupMutation = useMutation({
    mutationFn: totpApi.setup,
    onSuccess: (data) => setEnrollment(data),
  });

  const enableMutation = useMutation<{ enabled: boolean }, ApiError, string>({
    mutationFn: (code) => totpApi.enable(code),
    onSuccess: () => {
      setEnrollment(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "totp", "status"] });
    },
  });

  const disableMutation = useMutation<{ enabled: boolean }, ApiError, string>({
    mutationFn: (code) => totpApi.disable(code),
    onSuccess: () => {
      setShowDisableForm(false);
      queryClient.invalidateQueries({ queryKey: ["admin", "totp", "status"] });
    },
  });

  // The QR code is rendered entirely client-side from the otpauth:// URI -
  // the secret never leaves this page or goes to any third party, just
  // like showing it as plain text below the image.
  useEffect(() => {
    if (!enrollment) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(enrollment.otpauth_uri, { width: 220, margin: 1 }).then(setQrDataUrl);
  }, [enrollment]);

  if (isLoading) return <Spinner />;

  return (
    <div className="max-w-xl space-y-4">
      <h2 className="text-xl font-bold text-slate-900 dark:text-ink-100">Security</h2>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-800 dark:text-ink-100">Two-factor authentication</p>
          <Badge tone={status?.enabled ? "success" : "neutral"}>{status?.enabled ? "Enabled" : "Disabled"}</Badge>
        </div>
        <p className="mb-3 text-sm text-slate-600 dark:text-ink-400">
          Requires a code from an authenticator app (Google Authenticator, Authy, etc.) at every login, in
          addition to your password.
        </p>

        {!status?.enabled && !enrollment ? (
          <Button onClick={() => setupMutation.mutate()} loading={setupMutation.isPending}>
            Set up two-factor authentication
          </Button>
        ) : null}

        {enrollment ? (
          <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-ink-800">
            <div>
              <p className="mb-2 text-sm text-slate-600 dark:text-ink-400">
                Scan this with your authenticator app, or enter the key manually.
              </p>
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="TOTP QR code" className="rounded-lg border border-slate-200 dark:border-ink-700" />
              ) : null}
              <p className="mt-2 break-all rounded-lg bg-slate-50 p-2 font-mono text-xs text-slate-700 dark:bg-ink-800 dark:text-ink-100">
                {enrollment.secret}
              </p>
            </div>
            <TotpCodeForm
              title="Confirm setup"
              description="Enter the 6-digit code your app is now showing to finish enabling two-factor authentication."
              submitLabel="Enable"
              onSubmit={(code) => enableMutation.mutate(code)}
              onCancel={() => setEnrollment(null)}
              pending={enableMutation.isPending}
              error={enableMutation.error?.response?.data?.detail}
            />
          </div>
        ) : null}

        {status?.enabled && !showDisableForm ? (
          <Button variant="danger" onClick={() => setShowDisableForm(true)}>
            Disable two-factor authentication
          </Button>
        ) : null}

        {showDisableForm ? (
          <div className="border-t border-slate-100 pt-4 dark:border-ink-800">
            <TotpCodeForm
              tone="danger"
              title="Disable two-factor authentication"
              description="Enter your current code to confirm."
              submitLabel="Disable"
              onSubmit={(code) => disableMutation.mutate(code)}
              onCancel={() => setShowDisableForm(false)}
              pending={disableMutation.isPending}
              error={disableMutation.error?.response?.data?.detail}
            />
          </div>
        ) : null}
      </Card>

      {isOwner || role === "it_admin" ? <SafetyRules /> : null}
      {isOwner ? <SecurityEvents /> : null}
    </div>
  );
}

/** What Lumi refused: for the owner only. */
function SecurityEvents() {
  const { data, isError } = useQuery({ queryKey: ["admin", "security", "events"], queryFn: securityApi.events });
  return (
    <Card>
      <p className="text-sm font-semibold text-slate-800 dark:text-ink-100">What Lumi stopped in the last 7 days</p>
      {isError ? (
        <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-300">
          This could not be loaded. Please open this page again.
        </p>
      ) : !data ? (
        <Spinner />
      ) : (
        <>
          <ul className="mt-2 text-sm text-slate-700 dark:text-ink-300">
            {data.week.map(({ what, count }) => (
              <li key={what} className="flex justify-between gap-4 border-t border-slate-100 py-2 dark:border-ink-800">
                {what} <b>{count}</b>
              </li>
            ))}
          </ul>
          <p className="mb-1 mt-4 text-sm font-semibold text-slate-800 dark:text-ink-100">The newest</p>
          {data.events.length ? (
            <ul className="max-h-96 overflow-y-auto text-sm text-slate-700 dark:text-ink-300">
              {data.events.map((event) => (
                <li key={event.id} className="border-t border-slate-100 py-2 dark:border-ink-800">
                  {event.what}
                  <span className="block break-all text-slate-600 dark:text-ink-400">
                    {[when(event.at), event.email, event.address].filter(Boolean).join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-600 dark:text-ink-400">Nothing was stopped.</p>
          )}
          <p className="mt-3 text-sm text-slate-600 dark:text-ink-400">
            Kept for 30 days. Many at once send you an email. Passwords and learners' words are never kept here.
          </p>
        </>
      )}
    </Card>
  );
}
