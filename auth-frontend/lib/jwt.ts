/**
 * Dependency-free JWT payload reader. Runs in the browser, in Node route
 * handlers and in the Edge middleware runtime.
 *
 * SECURITY: this only *decodes*; it never verifies the signature — the frontend
 * must not hold the signing secrets. Use it strictly for scheduling refreshes
 * and for UX-level redirects. `auth-backend`'s guards remain the only authority
 * on whether a token is genuine.
 */

function base64UrlDecode(segment: string): string {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));

  // TextDecoder keeps multi-byte names (e.g. "Zoë Dvořák") intact.
  return new TextDecoder().decode(bytes);
}

/** Returns the decoded payload, or `null` if the token is malformed. */
export function decodeJwt<T>(token: string | null | undefined): T | null {
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;

  try {
    return JSON.parse(base64UrlDecode(parts[1])) as T;
  } catch {
    return null;
  }
}

/** `exp` as epoch milliseconds, or `null` when absent/unreadable. */
export function getTokenExpiry(token: string | null | undefined): number | null {
  const payload = decodeJwt<{ exp?: number }>(token);
  return typeof payload?.exp === 'number' ? payload.exp * 1000 : null;
}

/**
 * True when the token is missing, unreadable, or expires within `leewaySeconds`.
 * The leeway keeps a token that is about to die from being treated as usable.
 */
export function isTokenExpired(token: string | null | undefined, leewaySeconds = 0): boolean {
  const expiresAt = getTokenExpiry(token);
  if (expiresAt === null) return true;
  return expiresAt - leewaySeconds * 1000 <= Date.now();
}

/** Seconds until expiry, clamped at zero. */
export function secondsUntilExpiry(token: string | null | undefined): number {
  const expiresAt = getTokenExpiry(token);
  if (expiresAt === null) return 0;
  return Math.max(0, Math.round((expiresAt - Date.now()) / 1000));
}

/** Shape check before a token is ever written into a cookie. */
export function looksLikeJwt(value: unknown): value is string {
  return typeof value === 'string' && /^[\w-]+\.[\w-]+\.[\w-]+$/.test(value);
}
