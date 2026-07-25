/**
 * Application-wide roles used for RBAC. Stored as a string array column on the
 * User entity and embedded in the access-token payload.
 */
export enum Role {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  USER = 'USER',
}
