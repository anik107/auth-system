import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { JwtConfig } from '../../../config/configuration';
import {
  AccessTokenPayload,
  AuthenticatedUser,
  RefreshTokenPayload,
} from '../../../common/interfaces/jwt-payload.interface';
import { RefreshToken } from '../entities/refresh-token.entity';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface SessionContext {
  userAgent?: string | null;
  ip?: string | null;
}

@Injectable()
export class TokenService {
  private readonly jwtConfig: JwtConfig;

  constructor(
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
    configService: ConfigService,
  ) {
    this.jwtConfig = configService.get<JwtConfig>('jwt')!;
  }

  private signAccessToken(user: AuthenticatedUser): string {
    const payload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      roles: user.roles,
    };
    return this.jwtService.sign(payload, {
      secret: this.jwtConfig.accessSecret,
      expiresIn: this.jwtConfig.accessTtl,
    });
  }

  private signRefreshToken(payload: RefreshTokenPayload): string {
    return this.jwtService.sign(payload, {
      secret: this.jwtConfig.refreshSecret,
      expiresIn: this.jwtConfig.refreshTtl,
    });
  }

  /**
   * Issues an access/refresh pair for a given family, persisting the hashed
   * refresh token. Used both for a brand-new login (fresh familyId) and for
   * rotation (existing familyId).
   */
  private async issuePairForFamily(
    user: AuthenticatedUser,
    familyId: string,
    context: SessionContext,
  ): Promise<TokenPair> {
    const jti = uuidv4();
    const accessToken = this.signAccessToken(user);
    const refreshToken = this.signRefreshToken({
      sub: user.id,
      familyId,
      jti,
    });

    const decoded = this.jwtService.decode(refreshToken) as { exp: number };
    const tokenHash = await argon2.hash(refreshToken);

    const record = this.refreshTokenRepository.create({
      userId: user.id,
      familyId,
      jti,
      tokenHash,
      revoked: false,
      expiresAt: new Date(decoded.exp * 1000),
      userAgent: context.userAgent ?? null,
      ip: context.ip ?? null,
    });
    await this.refreshTokenRepository.save(record);

    return { accessToken, refreshToken };
  }

  /** Starts a brand-new session family (used on login and OAuth sign-in). */
  async issuePair(
    user: AuthenticatedUser,
    context: SessionContext = {},
  ): Promise<TokenPair> {
    return this.issuePairForFamily(user, uuidv4(), context);
  }

  /**
   * Rotates a refresh token. Detects reuse of an already-rotated/revoked token
   * and, in that case, revokes the entire family before rejecting the request.
   */
  async rotate(
    user: AuthenticatedUser,
    payload: RefreshTokenPayload,
    rawToken: string,
    context: SessionContext = {},
  ): Promise<TokenPair> {
    const record = await this.refreshTokenRepository.findOne({
      where: { jti: payload.jti },
    });

    // Unknown jti or family mismatch: token was never issued here (or already
    // pruned) — treat as compromise and burn the whole family if we know it.
    if (!record || record.familyId !== payload.familyId) {
      await this.revokeFamily(payload.familyId);
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Reuse of a token that was already rotated out (or explicitly revoked):
    // the strongest signal of theft — revoke the entire family.
    if (record.revoked) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    // The raw token must hash-match the stored record.
    const matches = await argon2.verify(record.tokenHash, rawToken);
    if (!matches) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (record.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    // Issue the replacement in the same family, then retire the current token.
    const pair = await this.issuePairForFamily(user, record.familyId, context);
    const replacement = await this.refreshTokenRepository.findOne({
      where: { familyId: record.familyId, revoked: false },
      order: { createdAt: 'DESC' },
    });

    record.revoked = true;
    record.replacedById = replacement?.id ?? null;
    await this.refreshTokenRepository.save(record);

    return pair;
  }

  /** Revokes every non-revoked token in a family. */
  async revokeFamily(familyId: string): Promise<void> {
    await this.refreshTokenRepository.update(
      { familyId, revoked: false },
      { revoked: true },
    );
  }

  /** Revokes all active refresh tokens for a user (logout / password reset). */
  async revokeAllForUser(userId: string): Promise<void> {
    await this.refreshTokenRepository.update(
      { userId, revoked: false },
      { revoked: true },
    );
  }
}
