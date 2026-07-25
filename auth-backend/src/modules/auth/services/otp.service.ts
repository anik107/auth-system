import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import { randomInt } from 'crypto';
import { OtpConfig } from '../../../config/configuration';
import { RedisService } from '../../../redis/redis.service';

export enum OtpPurpose {
  ACTIVATION = 'activation',
  RESET = 'reset',
}

@Injectable()
export class OtpService {
  private readonly config: OtpConfig;

  constructor(
    private readonly redisService: RedisService,
    configService: ConfigService,
  ) {
    this.config = configService.get<OtpConfig>('otp')!;
  }

  get ttlMinutes(): number {
    return Math.floor(this.config.ttlSeconds / 60);
  }

  private otpKey(purpose: OtpPurpose, email: string): string {
    return `otp:${purpose}:${email.toLowerCase()}`;
  }

  private resendKey(purpose: OtpPurpose, email: string): string {
    return `otp:resend:${purpose}:${email.toLowerCase()}`;
  }

  private generateCode(): string {
    // Cryptographically secure 6-digit code, zero-padded.
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  /**
   * Generates a fresh OTP, stores its hash in Redis under a TTL, and returns the
   * plaintext code so the caller can email it. Overwrites any existing code for
   * the same purpose/email.
   */
  async issue(purpose: OtpPurpose, email: string): Promise<string> {
    const code = this.generateCode();
    const hash = await argon2.hash(code);
    await this.redisService.setWithTtl(
      this.otpKey(purpose, email),
      hash,
      this.config.ttlSeconds,
    );
    return code;
  }

  /**
   * Enforces the resend rate limit. Throws 429 once the max is exceeded within
   * the configured window.
   */
  async enforceResendLimit(purpose: OtpPurpose, email: string): Promise<void> {
    const count = await this.redisService.incrementWithWindow(
      this.resendKey(purpose, email),
      this.config.resendWindowSeconds,
    );
    if (count > this.config.resendMax) {
      throw new HttpException(
        'Too many OTP requests. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /**
   * Verifies a submitted code against the stored hash. On success the code is
   * consumed (deleted) so it cannot be replayed. Returns false when no code
   * exists or the code is wrong.
   */
  async verify(
    purpose: OtpPurpose,
    email: string,
    code: string,
  ): Promise<boolean> {
    const key = this.otpKey(purpose, email);
    const hash = await this.redisService.get(key);
    if (!hash) {
      return false;
    }

    const valid = await argon2.verify(hash, code);
    if (valid) {
      await this.redisService.del(key);
    }
    return valid;
  }
}
