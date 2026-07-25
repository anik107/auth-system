'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { login as loginRequest, getCurrentUser } from '@/lib/api/endpoints';
import { broadcastAuthEvent, endSession } from '@/lib/api/session';
import { hasAllRoles, hasAnyRole, useAuthStore } from '@/lib/store/auth-store';
import { sanitizeRedirect } from '@/lib/utils';
import type { LoginInput } from '@/lib/validations/auth';
import type { Role } from '@/types/auth';

/**
 * The single entry point components use to read or change auth state.
 *
 * Individual selectors are subscribed to separately so a component that only
 * reads `user` does not re-render every time the access token rotates.
 */
export function useAuth() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const status = useAuthStore((state) => state.status);

  const isAuthenticated = status === 'authenticated' && Boolean(accessToken);
  const isLoading = status === 'idle' || status === 'loading';

  /**
   * Signs in through the BFF, which parks the refresh token in an httpOnly
   * cookie and hands back only the access token. `redirectTo` is sanitised so a
   * crafted `?next=` cannot bounce the user to another origin.
   */
  const login = useCallback(
    async (input: LoginInput, redirectTo?: string | null) => {
      const session = await loginRequest(input);

      useAuthStore.getState().setSession(session);
      broadcastAuthEvent({ type: 'login' });

      const target = sanitizeRedirect(redirectTo);
      router.replace(target);
      // The dashboard is server-rendered behind middleware; refresh so it is
      // re-fetched with the new cookie rather than served from the router cache.
      router.refresh();

      return session;
    },
    [router],
  );

  /** Revokes every session server-side, clears cookies, then hard-navigates. */
  const logout = useCallback(async () => {
    await endSession({ reason: 'signed-out' });
  }, []);

  /** Re-reads the profile from `/auth/me`, e.g. after a role change. */
  const refreshUser = useCallback(async () => {
    const profile = await getCurrentUser();
    useAuthStore.getState().setUser(profile);
    return profile;
  }, []);

  const hasRole = useCallback((role: Role) => hasAnyRole(user?.roles, [role]), [user?.roles]);

  const hasAny = useCallback(
    (roles: readonly Role[]) => hasAnyRole(user?.roles, roles),
    [user?.roles],
  );

  const hasAll = useCallback(
    (roles: readonly Role[]) => hasAllRoles(user?.roles, roles),
    [user?.roles],
  );

  return {
    user,
    accessToken,
    status,
    isAuthenticated,
    isLoading,
    login,
    logout,
    refreshUser,
    hasRole,
    hasAnyRole: hasAny,
    hasAllRoles: hasAll,
  };
}
