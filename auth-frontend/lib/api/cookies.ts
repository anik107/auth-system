import 'server-only';

import type { NextRequest, NextResponse } from 'next/server';
import type { Role } from '@/types/auth';

/**
 * Server-only cookie handling for the BFF routes.
 *
 * The refresh token is the highest-value secret in the system, so it is written
 * with `httpOnly` (invisible to JavaScript, therefore to XSS), `sameSite: lax`
 * (not sent on cross-site POSTs, which blocks CSRF against these routes while
 * still surviving the top-level GET redirect back from the OAuth provider),
 * `secure` in production, and `path: '/'`.
 */

export const REFRESH_COOKIE = 'auth_rt';

/**
 * Roles, duplicated into a cookie purely so the Edge middleware can gate
 * `/dashboard/admin` before rendering. It is httpOnly to keep it out of reach of
 * page scripts, but it is **not** a security boundary — a user can forge it with
 * a proxy and would only fool their own UI. `auth-backend`'s `RolesGuard` is the
 * authority on every actual data access.
 */
export const ROLES_COOKIE = 'auth_roles';

/**
 * Remembers the "Remember me" choice so that a rotation does not silently
 * upgrade a browser-session cookie into a 7-day persistent one.
 */
export const PERSIST_COOKIE = 'auth_persist';

const isProduction = process.env.NODE_ENV === 'production';

const secure = process.env.AUTH_COOKIE_SECURE
  ? process.env.AUTH_COOKIE_SECURE === 'true'
  : isProduction;

/** Default lifetime, kept in step with the backend's `JWT_REFRESH_TTL` (7 days). */
const DEFAULT_MAX_AGE = Number(process.env.AUTH_COOKIE_MAX_AGE ?? 60 * 60 * 24 * 7);

const baseOptions = {
  httpOnly: true,
  secure,
  sameSite: 'lax',
  path: '/',
} as const;

interface SetSessionCookiesArgs {
  response: NextResponse;
  refreshToken: string;
  roles: Role[];
  /**
   * `false` writes session cookies with no `maxAge`, so they die with the
   * browser — this is what makes "Remember me" mean something.
   */
  persistent: boolean;
}

export function setSessionCookies({
  response,
  refreshToken,
  roles,
  persistent,
}: SetSessionCookiesArgs) {
  const options = persistent ? { ...baseOptions, maxAge: DEFAULT_MAX_AGE } : baseOptions;

  response.cookies.set(REFRESH_COOKIE, refreshToken, options);
  response.cookies.set(ROLES_COOKIE, roles.join(','), options);
  response.cookies.set(PERSIST_COOKIE, persistent ? '1' : '0', options);

  return response;
}

/**
 * Reads back the original "Remember me" choice so a token rotation preserves it.
 * Defaults to a session cookie — the safer of the two if the marker is missing.
 */
export function readPersistencePreference(request: NextRequest): boolean {
  return request.cookies.get(PERSIST_COOKIE)?.value === '1';
}

/** Expires every session cookie. Always safe to call, even when none are set. */
export function clearSessionCookies(response: NextResponse) {
  for (const name of [REFRESH_COOKIE, ROLES_COOKIE, PERSIST_COOKIE]) {
    response.cookies.set(name, '', { ...baseOptions, maxAge: 0 });
  }
  return response;
}
