/**
 * The identity source an account was created through. Determines whether a
 * password is present and how the account can authenticate.
 */
export enum AuthProvider {
  LOCAL = 'LOCAL',
  GOOGLE = 'GOOGLE',
  GITHUB = 'GITHUB',
}
