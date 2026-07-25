# Auth Backend

Production-ready authentication & authorization backend built with **NestJS**, **TypeORM (PostgreSQL)**, **Passport**, **Argon2**, and **Redis**.

## Features

- **Local auth** — registration with email/password/full name, Argon2id password hashing.
- **Email OTP activation** — 6-digit codes stored hashed in Redis with a configurable TTL.
- **Dual-token JWT** — short-lived access token + long-lived refresh token.
- **Refresh-token rotation with reuse detection** — hashed refresh tokens are tracked per session "family"; replaying a rotated token revokes the whole family.
- **OTP verify / resend** with per-user resend rate limiting.
- **Forgot / reset password** via OTP, with revocation of all active sessions on reset.
- **OAuth2 SSO** — Google and GitHub; auto-provisions verified accounts.
- **RBAC** — `ADMIN`, `USER`, `MANAGER` roles with `@Public()`, `@Roles()`, `@CurrentUser()` decorators and global `JwtAuthGuard` + `RolesGuard`.
- **Swagger** docs at `/docs`.

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Copy env and fill in secrets
cp .env.example .env

# 3. Start Postgres + Redis
docker compose up -d

# 4. Run the API (dev, watch mode)
npm run start:dev
```

The API listens on `http://localhost:3000` and Swagger UI is served at `http://localhost:3000/docs`.

> In development `DB_SYNCHRONIZE=true` auto-creates the schema. **Disable it in production** and use TypeORM migrations instead.

## Environment Variables

See [.env.example](.env.example) for the full list (application, database, Redis, JWT, OTP, SMTP, and OAuth settings). The app validates every required variable at boot and refuses to start if any are missing or malformed.

## Auth Endpoints

| Method | Path                     | Auth       | Description                          |
| ------ | ------------------------ | ---------- | ------------------------------------ |
| POST   | `/auth/register`         | Public     | Register + send activation OTP       |
| POST   | `/auth/verify-otp`       | Public     | Activate account with OTP            |
| POST   | `/auth/resend-otp`       | Public     | Resend activation OTP (rate-limited) |
| POST   | `/auth/login`            | Public     | Sign in, returns token pair          |
| POST   | `/auth/refresh`          | Refresh JWT| Rotate tokens                        |
| POST   | `/auth/logout`           | Access JWT | Revoke refresh token(s)              |
| POST   | `/auth/forgot-password`  | Public     | Send password-reset OTP              |
| POST   | `/auth/reset-password`   | Public     | Reset password with OTP              |
| GET    | `/auth/me`               | Access JWT | Current user profile                 |
| GET    | `/auth/google`           | Public     | Start Google OAuth                   |
| GET    | `/auth/google/callback`  | Public     | Google OAuth callback                |
| GET    | `/auth/github`           | Public     | Start GitHub OAuth                   |
| GET    | `/auth/github/callback`  | Public     | GitHub OAuth callback                |

## Scripts

| Script              | Description                    |
| ------------------- | ------------------------------ |
| `npm run start:dev` | Run in watch mode              |
| `npm run build`     | Compile to `dist/`             |
| `npm run start:prod`| Run compiled build            |
| `npm run lint`      | Lint & auto-fix                |
| `npm test`          | Unit tests                     |
