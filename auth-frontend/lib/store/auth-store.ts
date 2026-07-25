import { create } from 'zustand';
import type { AuthStatus, Role, SessionResponse, UserProfile } from '@/types/auth';

/**
 * The client-side session.
 *
 * SECURITY: this store is deliberately **not** persisted. The access token lives
 * only in memory for the lifetime of the tab, so an XSS payload cannot lift it
 * out of localStorage/sessionStorage and it never survives a reload. The refresh
 * token is never here at all — it stays in the httpOnly cookie owned by the BFF
 * routes in `app/api/auth/*`.
 *
 * It is a Zustand store rather than plain Context because the Axios interceptors
 * live outside React and need `useAuthStore.getState()` to read the current
 * token without a hook.
 */
interface AuthState {
  accessToken: string | null;
  user: UserProfile | null;
  status: AuthStatus;

  /** True while a rotation is in flight — surfaced by the session panel. */
  isRefreshing: boolean;
  /** Epoch ms of the most recent successful token issue. */
  lastRefreshedAt: number | null;
  /** How many times the token has rotated since this page loaded. */
  rotationCount: number;

  setSession: (session: SessionResponse) => void;
  setUser: (user: UserProfile) => void;
  setStatus: (status: AuthStatus) => void;
  setRefreshing: (isRefreshing: boolean) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  accessToken: null,
  user: null,
  status: 'idle',
  isRefreshing: false,
  lastRefreshedAt: null,
  rotationCount: 0,

  setSession: ({ accessToken, user }) =>
    set((state) => ({
      accessToken,
      user,
      status: 'authenticated',
      lastRefreshedAt: Date.now(),
      // The very first issue is the session starting, not a rotation.
      rotationCount: state.accessToken ? state.rotationCount + 1 : state.rotationCount,
    })),

  setUser: (user) => set({ user }),

  setStatus: (status) => set({ status }),

  setRefreshing: (isRefreshing) => set({ isRefreshing }),

  clearSession: () =>
    set({
      accessToken: null,
      user: null,
      status: 'unauthenticated',
      isRefreshing: false,
    }),
}));

/** Non-reactive read for use outside React (interceptors, event handlers). */
export const getAccessToken = () => useAuthStore.getState().accessToken;

export const hasAnyRole = (roles: Role[] | undefined, allowed: readonly Role[]) =>
  Boolean(roles?.some((role) => allowed.includes(role)));

export const hasAllRoles = (roles: Role[] | undefined, required: readonly Role[]) =>
  required.every((role) => Boolean(roles?.includes(role)));
