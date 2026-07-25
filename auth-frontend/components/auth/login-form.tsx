'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { AlertCircle } from 'lucide-react';
import { PasswordField } from '@/components/auth/password-field';
import { AuthDivider, SocialAuthButtons } from '@/components/auth/social-auth-buttons';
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
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { isUnverifiedAccountError, toApiError } from '@/lib/api/errors';
import { loginSchema, type LoginInput } from '@/lib/validations/auth';

/** Explanations for the `?reason=` the app may have redirected here with. */
const REDIRECT_REASONS: Record<string, string> = {
  'session-expired': 'Your session expired. Please sign in again.',
  'oauth-failed': 'We could not complete that sign-in. Please try again.',
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();

  const nextPath = searchParams.get('next');
  const reason = searchParams.get('reason');
  const prefilledEmail = searchParams.get('email') ?? '';

  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(reason ? (REDIRECT_REASONS[reason] ?? null) : null);

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: prefilledEmail, password: '', rememberMe: true },
    mode: 'onTouched',
  });

  const isSubmitting = form.formState.isSubmitting;

  useEffect(() => {
    if (prefilledEmail) form.setFocus('password');
  }, [prefilledEmail, form]);

  async function onSubmit(values: LoginInput) {
    setFormError(null);
    setNotice(null);

    try {
      // `login` posts to the BFF, which stores the refresh token in an httpOnly
      // cookie and returns only the access token for in-memory use.
      await login(values, nextPath);
    } catch (error) {
      const apiError = toApiError(error);

      if (isUnverifiedAccountError(apiError)) {
        const verifyUrl = `/auth/verify-otp?email=${encodeURIComponent(values.email)}&resend=1`;

        setFormError('This account has not been activated yet.');
        toast.error('Account not activated', {
          description: 'Verify your email to finish setting up your account.',
          action: {
            label: 'Verify now',
            onClick: () => router.push(verifyUrl),
          },
          duration: 12000,
        });
        return;
      }

      // Anything else stays deliberately vague: revealing whether the email
      // exists would let an attacker enumerate accounts.
      setFormError(apiError.message);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-5" noValidate>
        {notice ? (
          <Alert variant="info">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        ) : null}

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
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between gap-2">
                <FormLabel>Password</FormLabel>
                <Link
                  href="/auth/forgot-password"
                  className="text-muted-foreground hover:text-foreground rounded text-sm underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <FormControl>
                <PasswordField
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="rememberMe"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border p-3">
              <div className="grid gap-0.5">
                <FormLabel htmlFor="remember-me">Remember me</FormLabel>
                <p id="remember-me-hint" className="text-muted-foreground text-xs">
                  Stay signed in on this device for 7 days. When off, you are signed out as
                  soon as the browser closes.
                </p>
              </div>
              <Switch
                id="remember-me"
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isSubmitting}
                aria-describedby="remember-me-hint"
              />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" loading={isSubmitting} loadingText="Signing in…">
          Sign in
        </Button>

        <AuthDivider />
        <SocialAuthButtons disabled={isSubmitting} />

        <p className="text-muted-foreground text-center text-sm">
          Don&apos;t have an account?{' '}
          <Link
            href="/auth/register"
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            Create one
          </Link>
        </p>
      </form>
    </Form>
  );
}
