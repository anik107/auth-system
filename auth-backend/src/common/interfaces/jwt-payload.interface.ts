import { Role } from '../enums/role.enum';

/** Payload embedded in the short-lived access token. */
export interface AccessTokenPayload {
  /** User id (subject). */
  sub: string;
  email: string;
  fullName: string;
  roles: Role[];
}

/** Payload embedded in the long-lived refresh token. */
export interface RefreshTokenPayload {
  /** User id (subject). */
  sub: string;
  /** Session family id — all rotations of one login share this. */
  familyId: string;
  /** Unique token id for this specific refresh token. */
  jti: string;
}

/**
 * Shape of `request.user` after the JWT access strategy validates a request.
 * This is what `@CurrentUser()` resolves to on protected routes.
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  roles: Role[];
}

/** `request.user` after the refresh strategy runs — carries the raw token too. */
export interface RefreshRequestUser extends RefreshTokenPayload {
  /** The raw refresh token as presented by the client, for hash comparison. */
  refreshToken: string;
}
