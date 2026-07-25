import axios from 'axios';
import { useAuthStore } from '@/lib/store/auth-store';

/**
 * Client for this app's own Backend-for-Frontend routes (`app/api/auth/*`).
 *
 * These are the only endpoints that touch the refresh token: the BFF reads and
 * writes it as an httpOnly cookie on the Next origin, so it never becomes
 * reachable from JavaScript. `withCredentials` is redundant for same-origin
 * requests but is set explicitly to document the intent.
 *
 * There is deliberately **no** 401 interceptor here — `/api/auth/refresh` is
 * itself the recovery path, so retrying it on 401 would recurse forever.
 */
export const bff = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

bff.interceptors.request.use((config) => {
  // `/api/auth/logout` proxies the bearer through to Nest so it can revoke the
  // session server-side before we drop the cookie.
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
