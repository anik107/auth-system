import { ApiProperty } from '@nestjs/swagger';
import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';

export class TokensDto {
  @ApiProperty({ description: 'Short-lived JWT access token.' })
  accessToken!: string;

  @ApiProperty({ description: 'Long-lived JWT refresh token.' })
  refreshToken!: string;
}

export class UserProfileDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({ example: 'Jane Doe' })
  fullName!: string;

  @ApiProperty({ enum: Role, isArray: true })
  roles!: Role[];

  @ApiProperty({ example: true })
  isEmailVerified!: boolean;

  @ApiProperty({ enum: AuthProvider })
  provider!: AuthProvider;
}

export class AuthResponseDto extends TokensDto {
  @ApiProperty({ type: UserProfileDto })
  user!: UserProfileDto;
}

export class MessageResponseDto {
  @ApiProperty({ example: 'Operation completed successfully.' })
  message!: string;
}
