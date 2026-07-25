import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AppConfig } from '../../config/configuration';
import {
  AuthenticatedUser,
  RefreshRequestUser,
} from '../../common/interfaces/jwt-payload.interface';
import {
  AuthResponseDto,
  MessageResponseDto,
  UserProfileDto,
} from './dto/auth-response.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { GithubAuthGuard } from './guards/github-auth.guard';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { JwtRefreshGuard } from './guards/jwt-refresh.guard';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { AuthService } from './services/auth.service';
import { SessionContext } from './services/token.service';
import { OAuthProfile } from './strategies/oauth-profile.interface';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private sessionContext(req: Request): SessionContext {
    return {
      userAgent: req.headers['user-agent'] ?? null,
      ip: req.ip ?? null,
    };
  }

  @Public()
  @Post('register')
  @ApiOperation({
    summary: 'Register a new account and send an activation OTP',
  })
  @ApiResponse({ status: 201, type: MessageResponseDto })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  register(@Body() dto: RegisterDto): Promise<MessageResponseDto> {
    return this.authService.register(dto);
  }

  @Public()
  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate an account with the emailed OTP' })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid or expired code' })
  verifyOtp(@Body() dto: VerifyOtpDto): Promise<MessageResponseDto> {
    return this.authService.verifyOtp(dto);
  }

  @Public()
  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resend the activation OTP (rate-limited)' })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @ApiResponse({ status: 429, description: 'Too many requests' })
  resendOtp(@Body() dto: ResendOtpDto): Promise<MessageResponseDto> {
    return this.authService.resendOtp(dto);
  }

  @Public()
  @UseGuards(LocalAuthGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials or inactive account',
  })
  login(
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: Request,
    @Body() _dto: LoginDto,
  ): Promise<AuthResponseDto> {
    return this.authService.login(user, this.sessionContext(req));
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Rotate the token pair using a valid refresh token',
  })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({
    status: 401,
    description: 'Invalid, expired or reused refresh token',
  })
  refresh(
    @CurrentUser() user: RefreshRequestUser,
    @Body() _dto: RefreshTokenDto,
    @Req() req: Request,
  ): Promise<AuthResponseDto> {
    return this.authService.refresh(
      user,
      user.refreshToken,
      this.sessionContext(req),
    );
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke all active refresh tokens for the user' })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  logout(@CurrentUser() user: AuthenticatedUser): Promise<MessageResponseDto> {
    return this.authService.logout(user.id);
  }

  @ApiBearerAuth()
  @Get('me')
  @ApiOperation({ summary: 'Get the current authenticated user' })
  @ApiResponse({ status: 200, type: UserProfileDto })
  @ApiResponse({ status: 401, description: 'Authentication required' })
  me(@CurrentUser() user: AuthenticatedUser): Promise<UserProfileDto> {
    return this.authService.getProfile(user.id);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a password-reset OTP to the account email' })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  forgotPassword(@Body() dto: ForgotPasswordDto): Promise<MessageResponseDto> {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset the password using the emailed OTP' })
  @ApiResponse({ status: 200, type: MessageResponseDto })
  @ApiResponse({ status: 401, description: 'Invalid or expired code' })
  resetPassword(@Body() dto: ResetPasswordDto): Promise<MessageResponseDto> {
    return this.authService.resetPassword(dto);
  }

  // ── OAuth: Google ──────────────────────────────────────────────

  @Public()
  @UseGuards(GoogleAuthGuard)
  @Get('google')
  @ApiOperation({ summary: 'Start the Google OAuth2 flow' })
  @ApiResponse({ status: 302, description: 'Redirect to Google' })
  googleAuth(): void {
    // Redirect handled by GoogleAuthGuard.
  }

  @Public()
  @UseGuards(GoogleAuthGuard)
  @Get('google/callback')
  @ApiOperation({ summary: 'Google OAuth2 callback' })
  @ApiResponse({ status: 302, description: 'Redirect to frontend with tokens' })
  googleCallback(
    @CurrentUser() profile: OAuthProfile,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    return this.handleOAuthCallback(profile, req, res);
  }

  // ── OAuth: GitHub ──────────────────────────────────────────────

  @Public()
  @UseGuards(GithubAuthGuard)
  @Get('github')
  @ApiOperation({ summary: 'Start the GitHub OAuth2 flow' })
  @ApiResponse({ status: 302, description: 'Redirect to GitHub' })
  githubAuth(): void {
    // Redirect handled by GithubAuthGuard.
  }

  @Public()
  @UseGuards(GithubAuthGuard)
  @Get('github/callback')
  @ApiOperation({ summary: 'GitHub OAuth2 callback' })
  @ApiResponse({ status: 302, description: 'Redirect to frontend with tokens' })
  githubCallback(
    @CurrentUser() profile: OAuthProfile,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    return this.handleOAuthCallback(profile, req, res);
  }

  private async handleOAuthCallback(
    profile: OAuthProfile,
    req: Request,
    res: Response,
  ): Promise<void> {
    const auth = await this.authService.oauthLogin(
      profile,
      this.sessionContext(req),
    );
    const { frontendUrl } = this.configService.get<AppConfig>('app')!;
    const redirect = new URL('/oauth/callback', frontendUrl);
    redirect.searchParams.set('accessToken', auth.accessToken);
    redirect.searchParams.set('refreshToken', auth.refreshToken);
    res.redirect(redirect.toString());
  }
}
