import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/lib/store/auth-store';
import { endSession, refreshSession } from './session';

declare module 'axios' {
  interface AxiosRequestConfig {
    /**
     * Opt a request out of the 401 → silent-refresh interceptor. Set on public
     * auth endpoints, where a 401 means "wrong password" or "bad OTP" — not an
     * expired session — and attempting a refresh would wrongly sign the user out.
     */
    skipAuthRefresh?: boolean;
    /** Internal marker so a request is only ever replayed once. */
    _retried?: boolean;
  }
}

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

/**
 * Client for the Nest API, called directly from the browser with a bearer token.
 *
 * `withCredentials` stays off: this app's cookies belong to the Next origin and
 * must never be sent cross-origin to the API. Everything cookie-related goes
 * through `lib/api/bff.ts` instead.
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Silent-refresh interceptor.
 *
 * On a 401 the request is parked while `refreshSession()` rotates the token.
 * Because that helper is single-flight, ten simultaneous 401s produce exactly
 * one `/api/auth/refresh` call; all ten then replay against the new token. If
 * the refresh fails, the session is genuinely over and we tear it down.
 */
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as InternalAxiosRequestConfig | undefined;

    const isRetryable =
      config &&
      error.response?.status === 401 &&
      !config._retried &&
      !config.skipAuthRefresh;

    if (!isRetryable) {
      throw error;
    }

    config._retried = true;

    const accessToken = await refreshSession();

    if (!accessToken) {
      await endSession({ reason: 'session-expired' });
      throw error;
    }

    config.headers.Authorization = `Bearer ${accessToken}`;
    return api.request(config);
  },
);

/** Full URL for a backend OAuth entry point — used as a plain link target. */
export function oauthUrl(provider: 'google' | 'github') {
  return `${API_BASE_URL}/auth/${provider}`;
}
