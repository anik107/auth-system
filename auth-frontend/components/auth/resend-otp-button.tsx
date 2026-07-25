'use client';

import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCountdown } from '@/hooks/use-countdown';
import { useStoredDeadline } from '@/hooks/use-stored-deadline';
import { isRateLimitError, toApiError } from '@/lib/api/errors';
import { formatDuration, formatDurationSpoken } from '@/lib/utils';
import type { MessageResponse } from '@/types/auth';

/** Client-side breathing room between requests. */
const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Applied after a 429. Mirrors the backend's `OTP_RESEND_WINDOW_SECONDS` (15
 * minutes), which is the earliest the counter can free up.
 */
const RATE_LIMITED_COOLDOWN_SECONDS = 900;

interface ResendOtpButtonProps {
  email: string;
  /** Namespaces the stored cooldown, so activation and reset don't collide. */
  purpose: 'activation' | 'reset';
  onResend: (email: string) => Promise<MessageResponse>;
  disabled?: boolean;
}

/**
 * "Resend code" with a live countdown.
 *
 * The deadline is kept in `sessionStorage` rather than component state so a
 * refresh cannot be used to skip the wait, and a 429 from the backend's resend
 * limiter is converted into a longer, explained cooldown instead of a dead
 * button.
 */
export function ResendOtpButton({ email, purpose, onResend, disabled }: ResendOtpButtonProps) {
  const storageKey = `auth:otp-resend:${purpose}:${email.toLowerCase()}`;

  // Held in sessionStorage, so a reload restores the cooldown instead of
  // clearing it — refreshing the page must not be a way to skip the wait.
  const [cooldownUntil, setCooldownUntil] = useStoredDeadline(storageKey);
  const [sending, setSending] = useState(false);

  const { secondsLeft, isRunning } = useCountdown(cooldownUntil);

  const startCooldown = useCallback(
    (seconds: number) => setCooldownUntil(Date.now() + seconds * 1000),
    [setCooldownUntil],
  );

  async function handleResend() {
    if (isRunning || sending || !email) return;

    setSending(true);

    try {
      const { message } = await onResend(email);
      startCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success('Code sent', { description: message });
    } catch (error) {
      const apiError = toApiError(error);

      if (isRateLimitError(apiError)) {
        startCooldown(RATE_LIMITED_COOLDOWN_SECONDS);
        toast.error('Too many requests', {
          description:
            'You have requested several codes recently. Please wait before trying again.',
        });
        return;
      }

      toast.error('Could not resend the code', { description: apiError.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-1.5 text-center">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={handleResend}
        loading={sending}
        loadingText="Sending…"
        disabled={disabled || isRunning || !email}
        className="mx-auto"
      >
        <RotateCw className="size-4" aria-hidden="true" />
        Resend code
      </Button>

      {/* Polite live region: the countdown updates without interrupting. */}
      <p className="text-muted-foreground min-h-5 text-xs" aria-live="polite">
        {isRunning ? (
          <>
            <span aria-hidden="true">You can request another code in {formatDuration(secondsLeft)}</span>
            <span className="sr-only">
              You can request another code in {formatDurationSpoken(secondsLeft)}
            </span>
          </>
        ) : (
          <span>Didn&apos;t get the email? Check your spam folder.</span>
        )}
      </p>
    </div>
  );
}
