'use client';

import { REGEXP_ONLY_DIGITS } from 'input-otp';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from '@/components/ui/input-otp';

interface OtpFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Fires once the sixth digit lands — lets the form auto-submit. */
  onComplete?: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  /** Wired up by `FormControl`; forwarded onto the real input. */
  id?: string;
  'aria-describedby'?: string;
}

/**
 * Six-digit code entry.
 *
 * `autoComplete="one-time-code"` is what lets iOS and Android offer the code
 * straight from the SMS/email notification, and `inputMode="numeric"` brings up
 * the number pad. Digits only, matching the backend's `@Length(6, 6)` check.
 */
export function OtpField({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  id,
  'aria-describedby': describedBy,
}: OtpFieldProps) {
  return (
    <InputOTP
      id={id}
      maxLength={6}
      pattern={REGEXP_ONLY_DIGITS}
      value={value}
      onChange={onChange}
      onComplete={onComplete}
      disabled={disabled}
      inputMode="numeric"
      autoComplete="one-time-code"
      aria-label="6-digit verification code"
      aria-invalid={invalid}
      aria-describedby={describedBy}
      containerClassName="justify-center"
    >
      <InputOTPGroup>
        <InputOTPSlot index={0} aria-invalid={invalid} />
        <InputOTPSlot index={1} aria-invalid={invalid} />
        <InputOTPSlot index={2} aria-invalid={invalid} />
      </InputOTPGroup>
      <InputOTPSeparator />
      <InputOTPGroup>
        <InputOTPSlot index={3} aria-invalid={invalid} />
        <InputOTPSlot index={4} aria-invalid={invalid} />
        <InputOTPSlot index={5} aria-invalid={invalid} />
      </InputOTPGroup>
    </InputOTP>
  );
}
