'use client';

import type { ReactNode } from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { Role } from '@/types/auth';

interface RoleGuardProps {
  /** Roles permitted to see `children`. */
  roles: readonly Role[];
  children: ReactNode;
  /** Rendered instead when the check fails. Defaults to nothing at all. */
  fallback?: ReactNode;
  /** Require *every* listed role rather than any one of them. */
  requireAll?: boolean;
  /** Rendered while the session is still being restored. */
  loadingFallback?: ReactNode;
}

/**
 * Conditionally renders UI for a set of roles:
 *
 * ```tsx
 * <RoleGuard roles={['ADMIN', 'MANAGER']}>
 *   <TeamSettingsPanel />
 * </RoleGuard>
 * ```
 *
 * SCOPE: this hides UI, it does not protect data. Roles come from the access
 * token held in memory, which the user could tamper with in their own browser —
 * all that achieves is rendering a panel whose API calls `auth-backend`'s
 * `RolesGuard` will reject. Never rely on this alone to keep information
 * private; keep the privileged data behind a privileged endpoint.
 */
export function RoleGuard({
  roles,
  children,
  fallback = null,
  requireAll = false,
  loadingFallback = null,
}: RoleGuardProps) {
  const { isLoading, isAuthenticated, hasAnyRole, hasAllRoles } = useAuth();

  if (isLoading) return <>{loadingFallback}</>;
  if (!isAuthenticated) return <>{fallback}</>;

  const permitted = requireAll ? hasAllRoles(roles) : hasAnyRole(roles);

  return <>{permitted ? children : fallback}</>;
}
