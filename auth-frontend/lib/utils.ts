import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Up to two initials for an avatar, falling back to the email local part. */
export function getInitials(fullName?: string | null, email?: string | null) {
  const source = fullName?.trim() || email?.split('@')[0]?.replace(/[._-]+/g, ' ') || '';
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();

  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

/** `95` → `1:35`. Used by the resend and token-expiry countdowns. */
export function formatDuration(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/** Same value, spoken for screen readers: `1 minute 35 seconds`. */
export function formatDurationSpoken(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  const parts: string[] = [];

  if (minutes > 0) parts.push(`${minutes} minute${minutes === 1 ? '' : 's'}`);
  if (seconds > 0 || minutes === 0) {
    parts.push(`${seconds} second${seconds === 1 ? '' : 's'}`);
  }

  return parts.join(' ');
}

/** Masks an address for confirmation screens: `ja••••oe@example.com`. */
export function maskEmail(email: string) {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0]}•@${domain}`;

  return `${local.slice(0, 2)}${'•'.repeat(Math.min(6, local.length - 2))}${local.slice(-1)}@${domain}`;
}

/**
 * Only allow same-origin, path-absolute redirect targets. Guards the `?next=`
 * parameter against open-redirect and `javascript:` payloads.
 */
export function sanitizeRedirect(target: string | null | undefined, fallback = '/dashboard') {
  if (!target) return fallback;
  if (!target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
    return fallback;
  }
  return target;
}
