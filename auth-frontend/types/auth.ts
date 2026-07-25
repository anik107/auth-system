/**
 * Mirrors of the backend contract in `auth-backend/src`. Keep these in sync with
 * `common/enums/*.enum.ts` and `modules/auth/dto/auth-response.dto.ts`.
 */

export const ROLES = ['ADMIN', 'MANAGER', 'USER'] as const;
export type Role = (typeof ROLES)[number];

export const AUTH_PROVIDERS = ['LOCAL', 'GOOGLE', 'GITHUB'] as const;
export type AuthProvider = (typeof AUTH_PROVIDERS)[number];

/** `UserProfileDto` — returned by /auth/login, /auth/refresh and /auth/me. */
export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  roles: Role[];
  isEmailVerified: boolean;
  provider: AuthProvider;
}

/** `AuthResponseDto` — what Nest returns. Only ever seen by the BFF, never the browser. */
export interface BackendAuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

/**
 * What the BFF hands back to the browser. The refresh token is deliberately
 * absent: it lives only in the httpOnly cookie.
 */
export interface SessionResponse {
  accessToken: string;
  user: UserProfile;
}

/** `MessageResponseDto`. */
export interface MessageResponse {
  message: string;
}

/** Decoded (never verified) access-token payload — used for expiry scheduling. */
export interface AccessTokenClaims {
  sub: string;
  email: string;
  fullName: string;
  roles: Role[];
  iat: number;
  exp: number;
}

/** Decoded refresh-token payload. Only the middleware looks at this. */
export interface RefreshTokenClaims {
  sub: string;
  familyId: string;
  jti: string;
  iat: number;
  exp: number;
}

export type AuthStatus =
  | 'idle'
  | 'loading'
  | 'authenticated'
  | 'unauthenticated';
