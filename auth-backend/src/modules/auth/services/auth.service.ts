import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import {
  AuthResponseDto,
  MessageResponseDto,
  UserProfileDto,
} from '../dto/auth-response.dto';
import {
  AuthenticatedUser,
  RefreshTokenPayload,
} from '../../../common/interfaces/jwt-payload.interface';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/users.service';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { RegisterDto } from '../dto/register.dto';
import { ResendOtpDto } from '../dto/resend-otp.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import { MailService } from './mail.service';
import { OtpPurpose, OtpService } from './otp.service';
import { SessionContext, TokenService } from './token.service';

/** Generic response that avoids leaking whether an account exists. */
const GENERIC_OTP_MESSAGE =
  'If an account exists for that email, a code has been sent.';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly tokenService: TokenService,
    private readonly otpService: OtpService,
    private readonly mailService: MailService,
  ) {}

  private toProfile(user: User): UserProfileDto {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      roles: user.roles,
      isEmailVerified: user.isEmailVerified,
      provider: user.provider,
    };
  }

  private async buildAuthResponse(
    user: User,
    context: SessionContext,
  ): Promise<AuthResponseDto> {
    const tokens = await this.tokenService.issuePair(user, context);
    return { ...tokens, user: this.toProfile(user) };
  }

  /** Fresh profile read for `/auth/me`, so role or verification changes surface. */
  async getProfile(userId: string): Promise<UserProfileDto> {
    const user = await this.usersService.getByIdOrThrow(userId);
    return this.toProfile(user);
  }

  // ── Registration & activation ──────────────────────────────────

  async register(dto: RegisterDto): Promise<MessageResponseDto> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const user = await this.usersService.create({
      email: dto.email,
      fullName: dto.fullName,
      passwordHash,
      provider: AuthProvider.LOCAL,
      isEmailVerified: false,
    });

    const code = await this.otpService.issue(OtpPurpose.ACTIVATION, user.email);
    await this.mailService.sendActivationOtp(
      user.email,
      user.fullName,
      code,
      this.otpService.ttlMinutes,
    );

    return {
      message:
        'Registration successful. Please check your email for the activation code.',
    };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<MessageResponseDto> {
    const valid = await this.otpService.verify(
      OtpPurpose.ACTIVATION,
      dto.email,
      dto.otp,
    );
    if (!valid) {
      throw new UnauthorizedException('Invalid or expired code');
    }

    const user = await this.usersService.findByEmail(dto.email);
    if (user && !user.isEmailVerified) {
      await this.usersService.markEmailVerified(user.id);
    }

    return { message: 'Account activated successfully. You can now sign in.' };
  }

  async resendOtp(dto: ResendOtpDto): Promise<MessageResponseDto> {
    const user = await this.usersService.findByEmail(dto.email);

    // Only act (and rate-limit) for a real, not-yet-verified account, but always
    // return the same message to avoid account enumeration.
    if (user && !user.isEmailVerified) {
      await this.otpService.enforceResendLimit(
        OtpPurpose.ACTIVATION,
        user.email,
      );
      const code = await this.otpService.issue(
        OtpPurpose.ACTIVATION,
        user.email,
      );
      await this.mailService.sendActivationOtp(
        user.email,
        user.fullName,
        code,
        this.otpService.ttlMinutes,
      );
    }

    return { message: GENERIC_OTP_MESSAGE };
  }

  // ── Local sign-in ──────────────────────────────────────────────

  /**
   * Validates email/password credentials for the local Passport strategy.
   * Returns the user on success; throws otherwise.
   */
  async validateCredentials(email: string, password: string): Promise<User> {
    const user = await this.usersService.findByEmailWithPassword(email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isEmailVerified) {
      throw new UnauthorizedException(
        'Account not activated. Please verify your email first.',
      );
    }

    // Never expose the hash beyond this point.
    user.passwordHash = null;
    return user;
  }

  async login(
    user: AuthenticatedUser,
    context: SessionContext,
  ): Promise<AuthResponseDto> {
    // The local strategy hands back the trimmed `AuthenticatedUser`; re-read the
    // record so the response carries the full profile (provider, verification).
    const record = await this.usersService.getByIdOrThrow(user.id);
    return this.buildAuthResponse(record, context);
  }

  // ── Token refresh & logout ─────────────────────────────────────

  async refresh(
    payload: RefreshTokenPayload,
    rawToken: string,
    context: SessionContext,
  ): Promise<AuthResponseDto> {
    const user = await this.usersService.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokens = await this.tokenService.rotate(
      user,
      payload,
      rawToken,
      context,
    );
    return { ...tokens, user: this.toProfile(user) };
  }

  /**
   * Logs the user out by revoking all of their active refresh tokens. The
   * endpoint is protected by the access token, so the refresh jti is not
   * available here — revoking the whole user is the safe, deterministic choice.
   */
  async logout(userId: string): Promise<MessageResponseDto> {
    await this.tokenService.revokeAllForUser(userId);
    return { message: 'Logged out successfully.' };
  }

  // ── Password reset ─────────────────────────────────────────────

  async forgotPassword(dto: ForgotPasswordDto): Promise<MessageResponseDto> {
    const user = await this.usersService.findByEmail(dto.email);

    if (user) {
      await this.otpService.enforceResendLimit(OtpPurpose.RESET, user.email);
      const code = await this.otpService.issue(OtpPurpose.RESET, user.email);
      await this.mailService.sendPasswordResetOtp(
        user.email,
        user.fullName,
        code,
        this.otpService.ttlMinutes,
      );
    }

    return { message: GENERIC_OTP_MESSAGE };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<MessageResponseDto> {
    const valid = await this.otpService.verify(
      OtpPurpose.RESET,
      dto.email,
      dto.otp,
    );
    if (!valid) {
      throw new UnauthorizedException('Invalid or expired code');
    }

    const user = await this.usersService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid or expired code');
    }

    const passwordHash = await argon2.hash(dto.newPassword, {
      type: argon2.argon2id,
    });
    await this.usersService.updatePassword(user.id, passwordHash);

    // Invalidate every existing session after a password change.
    await this.tokenService.revokeAllForUser(user.id);

    return { message: 'Password reset successfully. Please sign in again.' };
  }

  async oauthLogin(
    params: {
      email: string;
      fullName: string;
      provider: AuthProvider;
      providerId: string;
    },
    context: SessionContext,
  ): Promise<AuthResponseDto> {
    const user = await this.usersService.findOrCreateFromOAuth(params);
    return this.buildAuthResponse(user, context);
  }
}
