import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { MailConfig } from '../../../config/configuration';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private transporter!: nodemailer.Transporter;
  private from!: string;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit(): void {
    const mail = this.configService.get<MailConfig>('mail')!;
    this.from = mail.from;
    this.transporter = nodemailer.createTransport({
      host: mail.host,
      port: mail.port,
      secure: mail.secure,
      auth: {
        user: mail.user,
        pass: mail.password,
      },
    });
  }

  private async send(to: string, subject: string, html: string): Promise<void> {
    try {
      await this.transporter.sendMail({ from: this.from, to, subject, html });
    } catch (error) {
      this.logger.error(
        `Failed to send "${subject}" email to ${to}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }
  }

  async sendActivationOtp(
    to: string,
    fullName: string,
    otp: string,
    ttlMinutes: number,
  ): Promise<void> {
    const subject = 'Activate your account';
    const html = `
      <p>Hi ${fullName},</p>
      <p>Use the following code to activate your account:</p>
      <h2 style="letter-spacing:4px;">${otp}</h2>
      <p>This code expires in ${ttlMinutes} minutes. If you didn't request this, you can ignore this email.</p>
    `;
    await this.send(to, subject, html);
  }

  async sendPasswordResetOtp(
    to: string,
    fullName: string,
    otp: string,
    ttlMinutes: number,
  ): Promise<void> {
    const subject = 'Reset your password';
    const html = `
      <p>Hi ${fullName},</p>
      <p>Use the following code to reset your password:</p>
      <h2 style="letter-spacing:4px;">${otp}</h2>
      <p>This code expires in ${ttlMinutes} minutes. If you didn't request a password reset, please secure your account.</p>
    `;
    await this.send(to, subject, html);
  }
}
