import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';

/**
 * Internal payload used by UsersService to persist a new user. Not exposed as a
 * request body — request validation lives in the auth module's DTOs.
 */
export interface CreateUserDto {
  email: string;
  fullName: string;
  passwordHash?: string | null;
  provider?: AuthProvider;
  providerId?: string | null;
  isEmailVerified?: boolean;
  roles?: Role[];
}
