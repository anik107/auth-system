import { bff } from './bff';
import { useAuthStore } from '@/lib/store/auth-store';
import type { SessionResponse } from '@/types/auth';

// ── Cross-tab coordination ───────────────────────────────────────

const AUTH_CHANNEL_NAME = 'auth-frontend:session';

export type AuthBroadcast = { type: 'logout' } | { type: 'login' };

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  channel ??= new BroadcastChannel(AUTH_CHANNEL_NAME);
  return channel;
}

/** A BroadcastChannel never echoes to the sender, so this only reaches other tabs. */
export function broadcastAuthEvent(message: AuthBroadcast) {
  getChannel()?.postMessage(message);
}

export function subscribeToAuthEvents(handler: (message: AuthBroadcast) => void) {
  const target = getChannel();
  if (!target) return () => {};

  const listener = (event: MessageEvent<AuthBroadcast>) => handler(event.data);
  target.addEventListener('message', listener);

  return () => target.removeEventListener('message', listener);
}

// ── Silent refresh ───────────────────────────────────────────────

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Exchanges the httpOnly refresh cookie for a fresh access token.
 *
 * CRITICAL: this is single-flight. `auth-backend`'s `TokenService.rotate()`
 * treats a replayed refresh token as theft and revokes the **entire session
 * family**, logging the user out of every device. So two concurrent refreshes
 * are not merely wasteful — they destroy the session. Every caller (the 401
 * interceptor, the proactive expiry timer, the mount bootstrap, the
 * visibility-change handler) funnels through this one promise.
 *
 * Resolves to the new access token, or `null` when the session is truly gone.
 */
export function refreshSession(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  useAuthStore.getState().setRefreshing(true);

  refreshInFlight = (async () => {
    try {
      const { data } = await bff.post<SessionResponse>('/auth/refresh');
      useAuthStore.getState().setSession(data);
      return data.accessToken;
    } catch {
      // The BFF has already cleared the cookies on a failed rotation.
      useAuthStore.getState().clearSession();
      return null;
    }
  })().finally(() => {
    refreshInFlight = null;
    useAuthStore.getState().setRefreshing(false);
  });

  return refreshInFlight;
}

let bootstrapInFlight: Promise<string | null> | null = null;

/**
 * The one refresh performed when the app mounts, to turn an httpOnly cookie back
 * into an in-memory access token after a reload or an OAuth redirect.
 *
 * Memoised for the lifetime of the page rather than per-call, because React
 * StrictMode double-invokes effects in development: the second invocation can
 * land *after* the first refresh resolved, which would look like token reuse to
 * the backend and revoke the family.
 */
export function bootstrapSession(): Promise<string | null> {
  bootstrapInFlight ??= refreshSession();
  return bootstrapInFlight;
}

// ── Ending the session ───────────────────────────────────────────

interface EndSessionOptions {
  /** Appended to the login URL so it can explain why the user landed there. */
  reason?: 'session-expired' | 'signed-out';
  /** Set false to clear state without navigating. */
  redirect?: boolean;
}

/**
 * Revokes the session server-side, clears the cookies and wipes local state.
 *
 * The BFF clears cookies unconditionally, even if the Nest revocation call
 * fails, so a user can always get themselves signed out. The final navigation is
 * a full document load rather than a client-side route change: it guarantees
 * every in-memory fragment of the old session is gone.
 */
export async function endSession({ reason = 'signed-out', redirect = true }: EndSessionOptions = {}) {
  try {
    await bff.post('/auth/logout');
  } catch {
    // Best effort — local teardown below still happens.
  }

  useAuthStore.getState().clearSession();
  broadcastAuthEvent({ type: 'logout' });

  if (redirect && typeof window !== 'undefined') {
    const target = reason === 'signed-out' ? '/auth/login' : `/auth/login?reason=${reason}`;
    window.location.assign(target);
  }
}
