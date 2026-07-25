import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-github2';
import { VerifyCallback } from 'passport-oauth2';
import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { OAuthProviderConfig } from '../../../config/configuration';
import { OAuthProfile } from './oauth-profile.interface';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(configService: ConfigService) {
    const github = configService.get<OAuthProviderConfig>('github')!;
    super({
      clientID: github.clientId,
      clientSecret: github.clientSecret,
      callbackURL: github.callbackUrl,
      // 'user:email' ensures the account's email is returned by the API.
      scope: ['user:email'],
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
        new UnauthorizedException('GitHub account has no public email'),
        undefined,
      );
    }

    const user: OAuthProfile = {
      email,
      fullName: profile.displayName || profile.username || email,
      provider: AuthProvider.GITHUB,
      providerId: profile.id,
    };
    done(null, user);
  }
}
