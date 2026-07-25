'use client';

import { useState } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { AlertCircle, ArrowLeft, MailCheck } from 'lucide-react';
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
import { forgotPassword } from '@/lib/api/endpoints';
import { isRateLimitError, toApiError } from '@/lib/api/errors';
import { maskEmail } from '@/lib/utils';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/lib/validations/auth';

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
    mode: 'onTouched',
  });

  const isSubmitting = form.formState.isSubmitting;

  async function onSubmit(values: ForgotPasswordInput) {
    setFormError(null);

    try {
      const { message } = await forgotPassword(values);
      setSentTo(values.email);
      toast.success('Check your inbox', { description: message });
    } catch (error) {
      const apiError = toApiError(error);

      if (isRateLimitError(apiError)) {
        setFormError(
          'You have requested several codes recently. Please wait a few minutes before trying again.',
        );
        return;
      }

      setFormError(apiError.message);
    }
  }

  /**
   * Success state. The backend answers with the same generic message whether or
   * not the address exists, so this screen must not imply an account was found —
   * doing so would hand an attacker an account-enumeration oracle.
   */
  if (sentTo) {
    return (
      <div className="grid gap-5">
        <div
          className="bg-success/10 text-success mx-auto flex size-12 items-center justify-center rounded-full"
          aria-hidden="true"
        >
          <MailCheck className="size-6" />
        </div>

        <div className="grid gap-2 text-center" role="status" aria-live="polite">
          <p className="font-medium">Check your inbox</p>
          <p className="text-muted-foreground text-sm">
            If an account exists for{' '}
            <span className="text-foreground font-medium">{maskEmail(sentTo)}</span>, we&apos;ve
            sent a 6-digit reset code. It expires in 10 minutes.
          </p>
        </div>

        <Button asChild className="w-full">
          <Link href={`/auth/reset-password?email=${encodeURIComponent(sentTo)}`}>
            Enter reset code
          </Link>
        </Button>

        <Button
          type="button"
          variant="ghost"
          className="w-full"
          onClick={() => {
            setSentTo(null);
            form.reset({ email: sentTo });
          }}
        >
          Use a different email
        </Button>
      </div>
    );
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
                  autoFocus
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
          loadingText="Sending code…"
        >
          Send reset code
        </Button>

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
