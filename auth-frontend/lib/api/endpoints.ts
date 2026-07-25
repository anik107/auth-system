import { api } from './client';
import { bff } from './bff';
import { toApiError } from './errors';
import type { MessageResponse, SessionResponse, UserProfile } from '@/types/auth';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  VerifyOtpInput,
} from '@/lib/validations/auth';

/**
 * The single place requests are shaped for the backend.
 *
 * `auth-backend/src/main.ts` enables `forbidNonWhitelisted: true`, so **any**
 * property the DTO does not declare turns the call into a 400. Form state
 * therefore has to be narrowed here: `confirmPassword` and `confirmNewPassword`
 * are client-side-only refinements, and `rememberMe` is consumed by our own BFF
 * to decide the cookie lifetime — none of them may reach Nest.
 *
 * Every function rejects with an `ApiError` so callers get one predictable shape.
 */

/** Public endpoints opt out of the silent-refresh interceptor (see client.ts). */
const PUBLIC = { skipAuthRefresh: true } as const;

async function request<T>(operation: () => Promise<{ data: T }>): Promise<T> {
  try {
    const { data } = await operation();
    return data;
  } catch (error) {
    throw toApiError(error);
  }
}

// ── Registration & activation (direct to Nest) ───────────────────

export function register(input: RegisterInput) {
  return request<MessageResponse>(() =>
    api.post(
      '/auth/register',
      {
        fullName: input.fullName,
        email: input.email,
        password: input.password,
      },
      PUBLIC,
    ),
  );
}

export function verifyOtp(input: VerifyOtpInput) {
  return request<MessageResponse>(() =>
    api.post('/auth/verify-otp', { email: input.email, otp: input.otp }, PUBLIC),
  );
}

export function resendOtp(email: string) {
  return request<MessageResponse>(() => api.post('/auth/resend-otp', { email }, PUBLIC));
}

// ── Password recovery (direct to Nest) ───────────────────────────

export function forgotPassword(input: ForgotPasswordInput) {
  return request<MessageResponse>(() =>
    api.post('/auth/forgot-password', { email: input.email }, PUBLIC),
  );
}

export function resetPassword(input: ResetPasswordInput) {
  return request<MessageResponse>(() =>
    api.post(
      '/auth/reset-password',
      {
        email: input.email,
        otp: input.otp,
        newPassword: input.newPassword,
      },
      PUBLIC,
    ),
  );
}

// ── Session (through the BFF, so the refresh cookie is set) ──────

export function login(input: LoginInput) {
  return request<SessionResponse>(() =>
    bff.post('/auth/login', {
      email: input.email,
      password: input.password,
      // Read by the BFF only: decides whether the refresh cookie persists
      // across browser restarts. Stripped before the call reaches Nest.
      rememberMe: input.rememberMe,
    }),
  );
}

// ── Authenticated (bearer token + silent refresh on 401) ─────────

export function getCurrentUser() {
  return request<UserProfile>(() => api.get('/auth/me'));
}
