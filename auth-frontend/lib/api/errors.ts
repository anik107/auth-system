import axios from 'axios';

/**
 * Nest's exception filter serialises errors as
 * `{ statusCode, message: string | string[], error }`. The array form comes from
 * the global ValidationPipe (one entry per failed constraint).
 */
interface NestErrorBody {
  statusCode?: number;
  message?: string | string[];
  error?: string;
}

export class ApiError extends Error {
  /** HTTP status, or 0 when the request never reached the server. */
  readonly status: number;
  /** Every message the server sent — validation errors arrive as a list. */
  readonly messages: string[];
  readonly isNetworkError: boolean;

  constructor(status: number, messages: string[], isNetworkError = false) {
    super(messages[0] ?? 'Something went wrong. Please try again.');
    this.name = 'ApiError';
    this.status = status;
    this.messages = messages;
    this.isNetworkError = isNetworkError;
  }
}

const FALLBACK_BY_STATUS: Record<number, string> = {
  400: 'The details you entered are not valid.',
  401: 'Your credentials could not be verified.',
  403: 'You do not have permission to do that.',
  404: 'We could not find what you were looking for.',
  409: 'That already exists.',
  429: 'Too many attempts. Please wait a moment and try again.',
  500: 'The server ran into a problem. Please try again shortly.',
};

/** Converts anything thrown by Axios (or elsewhere) into a predictable `ApiError`. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return new ApiError(
        0,
        ['Cannot reach the server. Check that the API is running and try again.'],
        true,
      );
    }

    const status = error.response.status;
    const body = error.response.data as NestErrorBody | undefined;
    const raw = body?.message;

    const messages = Array.isArray(raw)
      ? raw.filter((entry): entry is string => typeof entry === 'string')
      : typeof raw === 'string' && raw.trim()
        ? [raw]
        : [];

    if (messages.length === 0) {
      messages.push(FALLBACK_BY_STATUS[status] ?? 'Something went wrong. Please try again.');
    }

    return new ApiError(status, messages);
  }

  if (error instanceof Error && error.message) {
    return new ApiError(0, [error.message]);
  }

  return new ApiError(0, ['Something went wrong. Please try again.']);
}

/**
 * The backend rejects sign-in for an unverified account with a 401 carrying this
 * message (`auth.service.ts:validateCredentials`). Detecting it lets the login
 * form offer to jump straight to the OTP screen instead of showing a dead end.
 */
export function isUnverifiedAccountError(error: ApiError): boolean {
  return (
    error.status === 401 &&
    error.messages.some((message) => /not activated/i.test(message))
  );
}

/** 409 from `/auth/register` — the email is already taken. */
export function isEmailTakenError(error: ApiError): boolean {
  return error.status === 409;
}

/** 429 from the OTP resend / forgot-password rate limiter. */
export function isRateLimitError(error: ApiError): boolean {
  return error.status === 429;
}

/** 401 from `/auth/verify-otp` or `/auth/reset-password` — bad or expired code. */
export function isInvalidOtpError(error: ApiError): boolean {
  return error.status === 401;
}
