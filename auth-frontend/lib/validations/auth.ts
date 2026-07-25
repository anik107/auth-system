import { z } from 'zod';

/**
 * These schemas are a deliberate mirror of the backend's class-validator rules
 * (`auth-backend/src/modules/auth/dto/*.dto.ts`). Keeping them aligned means the
 * user sees a field-level message instead of a generic 400 from Nest.
 *
 * Note: `main.ts` runs the global ValidationPipe with `forbidNonWhitelisted:
 * true`, so any client-only field (confirmPassword, rememberMe) must be stripped
 * before the request leaves `lib/api/endpoints.ts` — an extra key is a 400.
 */

// ── Shared field schemas ─────────────────────────────────────────

/** `@IsEmail() @MaxLength(320)` */
export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .max(320, 'Email must be at most 320 characters')
  .pipe(z.email('Enter a valid email address'));

/** `@IsString() @MinLength(2) @MaxLength(200)` */
export const fullNameSchema = z
  .string()
  .trim()
  .min(2, 'Full name must be at least 2 characters')
  .max(200, 'Full name must be at most 200 characters');

/**
 * `@MinLength(8) @MaxLength(128)` plus the four lookaheads from
 * `register.dto.ts`. Split into separate rules so each failure gets its own
 * actionable message rather than one wall of text.
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-z]/, 'Include at least one lowercase letter')
  .regex(/[A-Z]/, 'Include at least one uppercase letter')
  .regex(/\d/, 'Include at least one number')
  .regex(/[^A-Za-z0-9]/, 'Include at least one special character');

/** `@Length(6, 6)` — the backend also expects digits only. */
export const otpSchema = z
  .string()
  .trim()
  .length(6, 'Enter all 6 digits')
  .regex(/^\d{6}$/, 'The code must be 6 digits');

/** Existing passwords are only checked for presence — never reveal the policy on sign-in. */
const currentPasswordSchema = z.string().min(1, 'Password is required');

// ── Form schemas ─────────────────────────────────────────────────

export const registerSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: currentPasswordSchema,
  rememberMe: z.boolean(),
});

export const verifyOtpSchema = z.object({
  email: emailSchema,
  otp: otpSchema,
});

export const resendOtpSchema = z.object({
  email: emailSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    email: emailSchema,
    otp: otpSchema,
    newPassword: passwordSchema,
    confirmNewPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Passwords do not match',
    path: ['confirmNewPassword'],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

// ── Password strength ────────────────────────────────────────────

export interface PasswordRule {
  id: string;
  label: string;
  satisfied: boolean;
}

export type PasswordStrengthLabel = 'Very weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';

export interface PasswordStrength {
  /** 0–5. The first four points are the backend's hard requirements. */
  score: number;
  label: PasswordStrengthLabel;
  rules: PasswordRule[];
  /** True once every backend requirement is met. */
  meetsPolicy: boolean;
}

/**
 * Scores a password against the backend policy, plus one bonus point for length.
 * Intentionally simple and synchronous — this is a UX hint, not a security
 * control, and the real check happens in `passwordSchema` and again in Nest.
 */
export function scorePassword(password: string): PasswordStrength {
  const rules: PasswordRule[] = [
    { id: 'length', label: 'At least 8 characters', satisfied: password.length >= 8 },
    { id: 'lower', label: 'One lowercase letter', satisfied: /[a-z]/.test(password) },
    { id: 'upper', label: 'One uppercase letter', satisfied: /[A-Z]/.test(password) },
    { id: 'number', label: 'One number', satisfied: /\d/.test(password) },
    { id: 'special', label: 'One special character', satisfied: /[^A-Za-z0-9]/.test(password) },
  ];

  const meetsPolicy = rules.every((rule) => rule.satisfied);
  const satisfied = rules.filter((rule) => rule.satisfied).length;

  // Cap at 4 until every rule passes, so "Very strong" always implies compliance.
  let score = Math.min(satisfied, 4);
  if (meetsPolicy && password.length >= 14) score = 5;
  if (password.length === 0) score = 0;

  const labels: PasswordStrengthLabel[] = [
    'Very weak',
    'Very weak',
    'Weak',
    'Fair',
    'Strong',
    'Very strong',
  ];

  return { score, label: labels[score]!, rules, meetsPolicy };
}
