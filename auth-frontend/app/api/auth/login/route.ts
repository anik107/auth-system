import { NextResponse } from 'next/server';
import { setSessionCookies } from '@/lib/api/cookies';
import { callBackend, forwardError, readJsonBody } from '@/lib/api/server';
import { looksLikeJwt } from '@/lib/jwt';
import type { BackendAuthResponse } from '@/types/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface LoginBody {
  email?: unknown;
  password?: unknown;
  rememberMe?: unknown;
}

/**
 * Signs in against Nest and converts the JSON token pair into a session:
 * the access token is returned to the browser to be held in memory, while the
 * refresh token is diverted into an httpOnly cookie and never reaches JavaScript.
 */
export async function POST(request: Request) {
  const body = await readJsonBody<LoginBody>(request);

  if (typeof body?.email !== 'string' || typeof body?.password !== 'string') {
    return NextResponse.json(
      { statusCode: 400, message: 'Email and password are required.' },
      { status: 400 },
    );
  }

  const result = await callBackend<BackendAuthResponse>('/auth/login', {
    method: 'POST',
    // `rememberMe` is ours alone. Nest runs `forbidNonWhitelisted`, so passing it
    // through would turn every sign-in into a 400.
    body: { email: body.email, password: body.password },
  });

  if (!result.ok || !result.data) {
    return forwardError(result);
  }

  const { accessToken, refreshToken, user } = result.data;

  if (!looksLikeJwt(accessToken) || !looksLikeJwt(refreshToken)) {
    return NextResponse.json(
      { statusCode: 502, message: 'The authentication service returned an unexpected response.' },
      { status: 502 },
    );
  }

  const response = NextResponse.json({ accessToken, user });

  return setSessionCookies({
    response,
    refreshToken,
    roles: user.roles,
    persistent: body.rememberMe === true,
  });
}
