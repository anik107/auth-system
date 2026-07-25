import { AuthProvider } from '../../../common/enums/auth-provider.enum';

/** Normalized identity returned by the OAuth strategies to the controller. */
export interface OAuthProfile {
  email: string;
  fullName: string;
  provider: AuthProvider;
  providerId: string;
}
