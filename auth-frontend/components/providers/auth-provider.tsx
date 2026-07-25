'use client';

import { useEffect } from 'react';
import { bootstrapSession, refreshSession, subscribeToAuthEvents } from '@/lib/api/session';
import { getTokenExpiry } from '@/lib/jwt';
import { useAuthStore } from '@/lib/store/auth-store';

/**
 * Refresh this far ahead of expiry. Long enough to absorb a slow round-trip and
 * clock skew, short enough that we are not rotating tokens needlessly.
 */
const REFRESH_LEEWAY_MS = 60_000;

/** Never schedule a timer tighter than this, to avoid a hot refresh loop. */
const MIN_REFRESH_DELAY_MS = 5_000;

/**
 * Owns the lifecycle of the in-memory session.
 *
 * Three jobs:
 *  1. On mount, trade the httpOnly refresh cookie for an access token, which is
 *     how a page reload and the OAuth redirect both restore a session.
 *  2. Keep that token fresh *proactively*, so a request never has to fail with a
 *     401 first and the user never sees a stalled button.
 *  3. Keep browser tabs in agreement — signing out in one signs out the rest.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const accessToken = useAuthStore((state) => state.accessToken);

  // 1 ─ Restore the session once per page load.
  useEffect(() => {
    const { status: current, setStatus } = useAuthStore.getState();
    if (current === 'idle') {
      setStatus('loading');
    }

    // `bootstrapSession` is memoised, so StrictMode's second effect pass reuses
    // the same promise rather than firing a second rotation — which the backend
    // would read as token reuse and punish by revoking every session.
    void bootstrapSession();
  }, []);

  // 2 ─ Rotate shortly before the current token expires.
  useEffect(() => {
    if (!accessToken) return;

    const expiresAt = getTokenExpiry(accessToken);
    if (expiresAt === null) return;

    const delay = Math.max(expiresAt - Date.now() - REFRESH_LEEWAY_MS, MIN_REFRESH_DELAY_MS);
    const timer = window.setTimeout(() => void refreshSession(), delay);

    return () => window.clearTimeout(timer);
  }, [accessToken]);

  // 3 ─ Catch up after the tab was backgrounded past the token's lifetime.
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.visibilityState !== 'visible') return;

      const { accessToken: current, status: currentStatus } = useAuthStore.getState();
      if (currentStatus !== 'authenticated') return;

      const expiresAt = getTokenExpiry(current);
      if (expiresAt === null || expiresAt - Date.now() <= REFRESH_LEEWAY_MS) {
        void refreshSession();
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // 4 ─ Mirror sign-out across tabs.
  useEffect(() => {
    return subscribeToAuthEvents((message) => {
      if (message.type === 'logout') {
        useAuthStore.getState().clearSession();
      }
    });
  }, []);

  return <>{children}</>;
}
