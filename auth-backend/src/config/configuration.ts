/**
 * Typed configuration factory. Values are read from the already-validated
 * environment (see env.validation.ts) and grouped into namespaces so services
 * can inject `ConfigService` and read `config.get('jwt.accessSecret')`, etc.
 */
export interface AppConfig {
  nodeEnv: string;
  port: number;
  appUrl: string;
  frontendUrl: string;
}

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  name: string;
  synchronize: boolean;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
}

export interface JwtConfig {
  accessSecret: string;
  accessTtl: string;
  refreshSecret: string;
  refreshTtl: string;
}

export interface OtpConfig {
  ttlSeconds: number;
  resendMax: number;
  resendWindowSeconds: number;
}

export interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
}

export interface OAuthProviderConfig {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

export interface Configuration {
  app: AppConfig;
  database: DatabaseConfig;
  redis: RedisConfig;
  jwt: JwtConfig;
  otp: OtpConfig;
  mail: MailConfig;
  google: OAuthProviderConfig;
  github: OAuthProviderConfig;
}

export default (): Configuration => ({
  app: {
    nodeEnv: process.env.NODE_ENV as string,
    port: parseInt(process.env.PORT as string, 10),
    appUrl: process.env.APP_URL as string,
    frontendUrl: process.env.FRONTEND_URL as string,
  },
  database: {
    host: process.env.DB_HOST as string,
    port: parseInt(process.env.DB_PORT as string, 10),
    username: process.env.DB_USERNAME as string,
    password: process.env.DB_PASSWORD as string,
    name: process.env.DB_NAME as string,
    synchronize: process.env.DB_SYNCHRONIZE === 'true',
  },
  redis: {
    host: process.env.REDIS_HOST as string,
    port: parseInt(process.env.REDIS_PORT as string, 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET as string,
    accessTtl: process.env.JWT_ACCESS_TTL as string,
    refreshSecret: process.env.JWT_REFRESH_SECRET as string,
    refreshTtl: process.env.JWT_REFRESH_TTL as string,
  },
  otp: {
    ttlSeconds: parseInt(process.env.OTP_TTL_SECONDS as string, 10),
    resendMax: parseInt(process.env.OTP_RESEND_MAX as string, 10),
    resendWindowSeconds: parseInt(
      process.env.OTP_RESEND_WINDOW_SECONDS as string,
      10,
    ),
  },
  mail: {
    host: process.env.MAIL_HOST as string,
    port: parseInt(process.env.MAIL_PORT as string, 10),
    secure: process.env.MAIL_SECURE === 'true',
    user: process.env.MAIL_USER as string,
    password: process.env.MAIL_PASSWORD as string,
    from: process.env.MAIL_FROM as string,
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID as string,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    callbackUrl: process.env.GOOGLE_CALLBACK_URL as string,
  },
  github: {
    clientId: process.env.GITHUB_CLIENT_ID as string,
    clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    callbackUrl: process.env.GITHUB_CALLBACK_URL as string,
  },
});
