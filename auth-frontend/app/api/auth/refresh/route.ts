import { NextResponse, type NextRequest } from 'next/server';
import {
  REFRESH_COOKIE,
  clearSessionCookies,
  readPersistencePreference,
  setSessionCookies,
} from '@/lib/api/cookies';
import { callBackend, forwardError } from '@/lib/api/server';
import { looksLikeJwt } from '@/lib/jwt';
import type { BackendAuthResponse } from '@/types/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Rotates the session. Reads the refresh token from the httpOnly cookie, hands
 * it to Nest in the body shape its refresh strategy expects, and writes the
 * replacement token straight back into the cookie.
 *
 * The client only ever receives the new access token — it cannot see, store or
 * leak the refresh token.
 *
 * Any failure clears the cookies: the backend rotates on every call and revokes
 * the whole family if a used token is replayed, so a token we failed to rotate
 * is worthless and keeping it would only cause a second, session-killing retry.
 */
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    return clearSessionCookies(
      NextResponse.json({ statusCode: 401, message: 'No active session.' }, { status: 401 }),
    );
  }

  const result = await callBackend<BackendAuthResponse>('/auth/refresh', {
    method: 'POST',
    body: { refreshToken },
  });

  if (!result.ok || !result.data) {
    return clearSessionCookies(forwardError(result));
  }

  const { accessToken, refreshToken: rotatedToken, user } = result.data;

  if (!looksLikeJwt(accessToken) || !looksLikeJwt(rotatedToken)) {
    return clearSessionCookies(
      NextResponse.json(
        { statusCode: 502, message: 'The authentication service returned an unexpected response.' },
        { status: 502 },
      ),
    );
  }

  const response = NextResponse.json({ accessToken, user });

  return setSessionCookies({
    response,
    refreshToken: rotatedToken,
    roles: user.roles,
    // Carry the original "Remember me" choice across the rotation.
    persistent: readPersistencePreference(request),
  });
}
