import { NextResponse, type NextRequest } from 'next/server';
import { REFRESH_COOKIE, clearSessionCookies } from '@/lib/api/cookies';
import { callBackend, readBearerToken } from '@/lib/api/server';
import type { BackendAuthResponse } from '@/types/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Ends the session everywhere.
 *
 * `POST /auth/logout` on the backend revokes *all* of the user's refresh tokens,
 * but it is guarded by the access token. If the caller's access token has
 * already expired — the common case for "my session went stale, get me out" — we
 * first spend the refresh cookie to mint a valid one, so the server-side
 * revocation still happens instead of being silently skipped.
 *
 * Cookies are cleared unconditionally at the end: a user must always be able to
 * sign out of this browser, even when the API is unreachable.
 */
export async function POST(request: NextRequest) {
  let accessToken = readBearerToken(request);
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!accessToken && refreshToken) {
    const rotated = await callBackend<BackendAuthResponse>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });

    if (rotated.ok && rotated.data) {
      accessToken = rotated.data.accessToken;
    }
  }

  if (accessToken) {
    // Best effort: a failure here still leaves the browser signed out locally.
    await callBackend('/auth/logout', { method: 'POST', accessToken });
  }

  return clearSessionCookies(NextResponse.json({ message: 'Signed out successfully.' }));
}
