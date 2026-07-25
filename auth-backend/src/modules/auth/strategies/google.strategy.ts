import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy, VerifyCallback } from 'passport-google-oauth20';
import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { OAuthProviderConfig } from '../../../config/configuration';
import { OAuthProfile } from './oauth-profile.interface';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(configService: ConfigService) {
    const google = configService.get<OAuthProviderConfig>('google')!;
    super({
      clientID: google.clientId,
      clientSecret: google.clientSecret,
      callbackURL: google.callbackUrl,
      scope: ['email', 'profile'],
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: VerifyCallback,
  ): void {
    const email = profile.emails?.[0]?.value;
    if (!email) {
      return done(
        new UnauthorizedException('Google account has no email'),
        undefined,
      );
    }

    const user: OAuthProfile = {
      email,
      fullName: profile.displayName || email,
      provider: AuthProvider.GOOGLE,
      providerId: profile.id,
    };
    done(null, user);
  }
}
