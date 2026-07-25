import { NextResponse, type NextRequest } from 'next/server';
import { isTokenExpired } from '@/lib/jwt';
import { ROLES } from '@/types/auth';
import type { Role } from '@/types/auth';

/**
 * Server-side route protection, evaluated at the edge before any page renders.
 *
 * SCOPE: this is a **UX guard**, not a security boundary. It can only read
 * cookies, and it deliberately does not hold the JWT secrets, so it decodes the
 * refresh token's `exp` without verifying the signature. A forged cookie would
 * get someone a rendered shell and nothing else — every byte of real data comes
 * from `auth-backend`, whose `JwtAuthGuard` and `RolesGuard` verify properly.
 *
 * What it buys us is the thing client-side checks cannot: no protected HTML is
 * ever sent to an unauthenticated visitor, and there is no post-hydration
 * redirect flash.
 */

const REFRESH_COOKIE = 'auth_rt';
const ROLES_COOKIE = 'auth_roles';

const LOGIN_PATH = '/auth/login';
const DEFAULT_AUTHENTICATED_PATH = '/dashboard';

/** Signed-out visitors are redirected away from these. */
const PROTECTED_PREFIXES = ['/dashboard'];

/** Signed-in visitors have no reason to see these. */
const GUEST_ONLY_PREFIXES = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-otp',
];

/** Extra role requirements layered on top of authentication. */
const ROLE_RESTRICTED: ReadonlyArray<{ prefix: string; allowed: readonly Role[] }> = [
  { prefix: '/dashboard/admin', allowed: ['ADMIN'] },
];

function matchesPrefix(pathname: string, prefixes: readonly string[]) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function readRoles(request: NextRequest): Role[] {
  const raw = request.cookies.get(ROLES_COOKIE)?.value;
  if (!raw) return [];

  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry): entry is Role => (ROLES as readonly string[]).includes(entry));
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  // An expired refresh token is as good as none — the rotation would fail anyway.
  const isAuthenticated = Boolean(refreshToken) && !isTokenExpired(refreshToken);

  // Resolve the root in one hop instead of bouncing through the login page.
  if (pathname === '/') {
    return NextResponse.redirect(
      new URL(isAuthenticated ? DEFAULT_AUTHENTICATED_PATH : LOGIN_PATH, request.url),
    );
  }

  if (!isAuthenticated && matchesPrefix(pathname, PROTECTED_PREFIXES)) {
    const loginUrl = new URL(LOGIN_PATH, request.url);
    loginUrl.searchParams.set('next', `${pathname}${search}`);

    const response = NextResponse.redirect(loginUrl);

    // Drop a stale cookie so the next request is not re-evaluated against it.
    if (refreshToken) {
      response.cookies.delete(REFRESH_COOKIE);
      response.cookies.delete(ROLES_COOKIE);
    }

    return response;
  }

  if (isAuthenticated && matchesPrefix(pathname, GUEST_ONLY_PREFIXES)) {
    return NextResponse.redirect(new URL(DEFAULT_AUTHENTICATED_PATH, request.url));
  }

  if (isAuthenticated) {
    const restriction = ROLE_RESTRICTED.find(({ prefix }) => matchesPrefix(pathname, [prefix]));

    if (restriction) {
      const roles = readRoles(request);
      const permitted = roles.some((role) => restriction.allowed.includes(role));

      if (!permitted) {
        const deniedUrl = new URL(DEFAULT_AUTHENTICATED_PATH, request.url);
        deniedUrl.searchParams.set('denied', pathname);
        return NextResponse.redirect(deniedUrl);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /**
     * Everything except Next internals, static assets, the BFF routes (which do
     * their own cookie handling) and the OAuth landing route (which must run
     * *before* a session cookie exists).
     */
    '/((?!_next/static|_next/image|api/auth|oauth/callback|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
