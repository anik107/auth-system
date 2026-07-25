'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { AlertCircle } from 'lucide-react';
import { OtpField } from '@/components/auth/otp-field';
import { ResendOtpButton } from '@/components/auth/resend-otp-button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { resendOtp, verifyOtp } from '@/lib/api/endpoints';
import { isInvalidOtpError, toApiError } from '@/lib/api/errors';
import { maskEmail } from '@/lib/utils';
import { verifyOtpSchema, type VerifyOtpInput } from '@/lib/validations/auth';

export function VerifyOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailFromQuery = searchParams.get('email') ?? '';
  // Arriving from the login screen means the account exists but was never
  // activated; send a fresh code immediately rather than making them ask.
  const shouldAutoResend = searchParams.get('resend') === '1';

  const [formError, setFormError] = useState<string | null>(null);
  const autoResendFired = useRef(false);

  const form = useForm<VerifyOtpInput>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { email: emailFromQuery, otp: '' },
    mode: 'onSubmit',
  });

  const email = useWatch({ control: form.control, name: 'email' });
  const isSubmitting = form.formState.isSubmitting;

  useEffect(() => {
    if (!shouldAutoResend || autoResendFired.current || !emailFromQuery) return;
    autoResendFired.current = true;

    void resendOtp(emailFromQuery)
      .then(({ message }) => toast.success('Code sent', { description: message }))
      .catch(() => {
        // The resend limiter may reject this; the manual button reports the
        // details, so staying quiet here avoids a confusing double message.
      });
  }, [shouldAutoResend, emailFromQuery]);

  async function onSubmit(values: VerifyOtpInput) {
    setFormError(null);

    try {
      const { message } = await verifyOtp(values);
      toast.success('Account activated', { description: message });
      router.push(`/auth/login?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      const apiError = toApiError(error);

      if (isInvalidOtpError(apiError)) {
        // Wipe the boxes so the next attempt starts from a clean field.
        form.setValue('otp', '');
        form.setError('otp', {
          type: 'server',
          message: 'That code is invalid or has expired. Request a new one below.',
        });
        return;
      }

      setFormError(apiError.message);
      toast.error('Verification failed', { description: apiError.message });
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-5" noValidate>
        {formError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}

        {emailFromQuery ? (
          <p className="text-muted-foreground text-center text-sm">
            We sent a 6-digit code to{' '}
            <span className="text-foreground font-medium">{maskEmail(emailFromQuery)}</span>
          </p>
        ) : (
          // Deep-linked without an address — ask for it rather than dead-ending.
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    type="email"
                    inputMode="email"
                    placeholder="jane@example.com"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}

        <FormField
          control={form.control}
          name="otp"
          render={({ field, fieldState }) => (
            <FormItem className="justify-items-center">
              <FormLabel className="sr-only">Verification code</FormLabel>
              <FormControl>
                <OtpField
                  value={field.value}
                  onChange={field.onChange}
                  // Submitting on the sixth digit removes a pointless click.
                  onComplete={() => void form.handleSubmit(onSubmit)()}
                  disabled={isSubmitting}
                  invalid={Boolean(fieldState.error)}
                />
              </FormControl>
              <FormMessage className="text-center" />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="w-full"
          loading={isSubmitting}
          loadingText="Verifying…"
        >
          Verify account
        </Button>

        <ResendOtpButton
          email={email}
          purpose="activation"
          onResend={resendOtp}
          disabled={isSubmitting}
        />

        <p className="text-muted-foreground text-center text-sm">
          Wrong address?{' '}
          <Link
            href="/auth/register"
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            Register again
          </Link>
        </p>
      </form>
    </Form>
  );
}
