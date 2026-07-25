import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookies, setSessionCookies } from '@/lib/api/cookies';
import { decodeJwt, looksLikeJwt } from '@/lib/jwt';
import type { AccessTokenClaims } from '@/types/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Landing point for Google/GitHub sign-in.
 *
 * `auth-backend`'s `handleOAuthCallback` redirects here with both tokens in the
 * query string. That is the riskiest moment in the whole flow, so this is a
 * **route handler rather than a page**: the tokens are consumed on the server
 * and the browser is immediately redirected to a clean URL. They therefore never
 * enter client-side JavaScript, the `Referer` header, or the session history —
 * all of which would happen if a rendered page read them from `useSearchParams`.
 *
 * The access token is read only to recover the roles for the middleware cookie
 * and is then discarded; the client mints its own by calling
 * `/api/auth/refresh`, so OAuth and a plain page reload share one code path.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);

  const accessToken = searchParams.get('accessToken');
  const refreshToken = searchParams.get('refreshToken');

  // Shape-check before anything is written to a cookie, so a hand-crafted link
  // cannot inject arbitrary content into the session cookie.
  if (!looksLikeJwt(accessToken) || !looksLikeJwt(refreshToken)) {
    return clearSessionCookies(
      NextResponse.redirect(new URL('/auth/login?reason=oauth-failed', origin), 303),
    );
  }

  const claims = decodeJwt<AccessTokenClaims>(accessToken);

  const response = NextResponse.redirect(new URL('/dashboard', origin), 303);

  return setSessionCookies({
    response,
    refreshToken,
    roles: claims?.roles ?? [],
    // An SSO sign-in has no "Remember me" checkbox; treat it as persistent.
    persistent: true,
  });
}
