import { useMutation } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { authApi } from "../api/authApi";
import { useAuthStore } from "../store/authStore";
import type { AuthResponse, LoginResult } from "../types";

export type AuthApiError = AxiosError<{ detail: string; captcha?: boolean }>;

export function useAuth() {
  const { token, user } = useAuthStore();

  function logout() {
    // The screen does not wait: without a connection the person is still out here.
    const now = useAuthStore.getState().token; // it can be newer than the one on the screen
    if (now) authApi.logout(now).catch(() => undefined);
    useAuthStore.getState().logout();
  }

  // Returns LoginResult, not always a real session - a caller (e.g.
  // AdminLoginPage) must check `"totp_required" in result` before
  // assuming login is complete. Only stores a session when it's real.
  const loginMutation = useMutation<LoginResult, AuthApiError, { email: string; password: string; captcha?: string }>({
    mutationFn: ({ email, password, captcha }) => authApi.login(email, password, captcha),
    onSuccess: (data) => {
      if ("token" in data) useAuthStore.getState().setSession(data);
    },
  });

  const verifyTotpMutation = useMutation<AuthResponse, AuthApiError, { totpPendingToken: string; code: string }>({
    mutationFn: ({ totpPendingToken, code }) => authApi.verifyTotp(totpPendingToken, code),
    onSuccess: (data) => useAuthStore.getState().setSession(data),
  });

  const registerMutation = useMutation<
    AuthResponse | { sent: true },
    AuthApiError,
    { email: string; name: string; password: string; captcha: string }
  >({
    mutationFn: ({ email, name, password, captcha }) => authApi.register(email, name, password, captcha),
    onSuccess: (data) => {
      if ("token" in data) useAuthStore.getState().setSession(data);
    },
  });

  return {
    token,
    user,
    isAuthenticated: Boolean(token),
    isAdmin: Boolean(user?.is_admin),
    login: loginMutation.mutateAsync,
    loginPending: loginMutation.isPending,
    loginError: loginMutation.error,
    verifyTotp: verifyTotpMutation.mutateAsync,
    verifyTotpPending: verifyTotpMutation.isPending,
    verifyTotpError: verifyTotpMutation.error,
    register: registerMutation.mutateAsync,
    registerPending: registerMutation.isPending,
    registerError: registerMutation.error,
    logout,
  };
}
