import 'server-only';

import { NextResponse } from 'next/server';

/**
 * Server-side helpers shared by the BFF route handlers. These run in the Node
 * runtime on the Next server and talk to Nest over `API_URL`, which can point at
 * an internal hostname that is never exposed to the browser.
 */

export const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export interface BackendResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  /** Raw error body from Nest, forwarded verbatim so the client can read it. */
  errorBody: unknown;
}

/**
 * Calls the Nest API and normalises the outcome. Network failures become a 503
 * rather than an unhandled throw, so the browser always receives JSON.
 */
export async function callBackend<T>(
  path: string,
  init: { method: 'GET' | 'POST'; body?: unknown; accessToken?: string | null },
): Promise<BackendResult<T>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (init.accessToken) {
    headers.Authorization = `Bearer ${init.accessToken}`;
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method: init.method,
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: 'no-store',
    });
  } catch {
    return {
      ok: false,
      status: 503,
      data: null,
      errorBody: { statusCode: 503, message: 'The authentication service is unavailable.' },
    };
  }

  const text = await response.text();
  let parsed: unknown = null;

  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  return {
    ok: response.ok,
    status: response.status,
    data: response.ok ? (parsed as T) : null,
    errorBody: response.ok
      ? null
      : (parsed ?? { statusCode: response.status, message: 'Request failed.' }),
  };
}

/** Forwards a Nest error to the browser with its original status and body. */
export function forwardError(result: BackendResult<unknown>) {
  return NextResponse.json(result.errorBody, { status: result.status });
}

/** Extracts the bearer token from an incoming request, if present. */
export function readBearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) return null;

  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

/** Safely parses a JSON request body, returning `null` when it is absent or malformed. */
export async function readJsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}
