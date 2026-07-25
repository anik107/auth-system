'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { AlertCircle, ArrowLeft, ShieldAlert } from 'lucide-react';
import { OtpField } from '@/components/auth/otp-field';
import { PasswordField } from '@/components/auth/password-field';
import { PasswordStrengthMeter } from '@/components/auth/password-strength-meter';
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
import { forgotPassword, resetPassword } from '@/lib/api/endpoints';
import { isInvalidOtpError, toApiError } from '@/lib/api/errors';
import { resetPasswordSchema, type ResetPasswordInput } from '@/lib/validations/auth';

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const emailFromQuery = searchParams.get('email') ?? '';
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      email: emailFromQuery,
      otp: '',
      newPassword: '',
      confirmNewPassword: '',
    },
    mode: 'onTouched',
  });

  const email = useWatch({ control: form.control, name: 'email' });
  const newPassword = useWatch({ control: form.control, name: 'newPassword' });
  const isSubmitting = form.formState.isSubmitting;

  async function onSubmit(values: ResetPasswordInput) {
    setFormError(null);

    try {
      const { message } = await resetPassword(values);

      toast.success('Password updated', { description: message });
      router.push(`/auth/login?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      const apiError = toApiError(error);

      if (isInvalidOtpError(apiError)) {
        form.setValue('otp', '');
        form.setError('otp', {
          type: 'server',
          message: 'That code is invalid or has expired. Request a new one below.',
        });
        return;
      }

      setFormError(apiError.message);
      toast.error('Could not reset your password', { description: apiError.message });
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

        <Alert variant="warning">
          <ShieldAlert aria-hidden="true" />
          <AlertDescription>
            Resetting your password signs you out of every device.
          </AlertDescription>
        </Alert>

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

        <FormField
          control={form.control}
          name="otp"
          render={({ field, fieldState }) => (
            <FormItem className="justify-items-center">
              <FormLabel>Reset code</FormLabel>
              <FormControl>
                <OtpField
                  value={field.value}
                  onChange={field.onChange}
                  disabled={isSubmitting}
                  invalid={Boolean(fieldState.error)}
                />
              </FormControl>
              <FormMessage className="text-center" />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="newPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>New password</FormLabel>
              <FormControl>
                <PasswordField
                  placeholder="Choose a new password"
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <PasswordStrengthMeter password={newPassword} />
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmNewPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirm new password</FormLabel>
              <FormControl>
                <PasswordField
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="w-full"
          loading={isSubmitting}
          loadingText="Updating password…"
        >
          Reset password
        </Button>

        <ResendOtpButton
          email={email}
          purpose="reset"
          onResend={(address) => forgotPassword({ email: address })}
          disabled={isSubmitting}
        />

        <Button asChild variant="ghost" className="w-full">
          <Link href="/auth/login">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to sign in
          </Link>
        </Button>
      </form>
    </Form>
  );
}
