'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { AlertCircle } from 'lucide-react';
import { PasswordField } from '@/components/auth/password-field';
import { PasswordStrengthMeter } from '@/components/auth/password-strength-meter';
import { AuthDivider, SocialAuthButtons } from '@/components/auth/social-auth-buttons';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { register as registerRequest } from '@/lib/api/endpoints';
import { isEmailTakenError, toApiError } from '@/lib/api/errors';
import { registerSchema, type RegisterInput } from '@/lib/validations/auth';

export function RegisterForm() {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
    mode: 'onTouched',
  });

  // `useWatch` subscribes to a single field, unlike `form.watch()` which
  // re-renders on every change and cannot be memoized by the React Compiler.
  const password = useWatch({ control: form.control, name: 'password' });
  const isSubmitting = form.formState.isSubmitting;

  async function onSubmit(values: RegisterInput) {
    setFormError(null);

    try {
      const { message } = await registerRequest(values);
      toast.success('Account created', { description: message });

      // The account exists but is inactive until the emailed OTP is confirmed.
      // Carry the address forward so the next screen does not have to ask again.
      router.push(`/auth/verify-otp?email=${encodeURIComponent(values.email)}`);
    } catch (error) {
      const apiError = toApiError(error);

      if (isEmailTakenError(apiError)) {
        form.setError('email', {
          type: 'server',
          message: 'An account with this email already exists.',
        });
        form.setFocus('email');
        return;
      }

      setFormError(apiError.message);
      toast.error('Registration failed', { description: apiError.message });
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

        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input
                  placeholder="Jane Doe"
                  autoComplete="name"
                  autoCapitalize="words"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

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
              <FormDescription>We&apos;ll send a 6-digit code here to activate your account.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordField
                  placeholder="Create a strong password"
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <PasswordStrengthMeter password={password} />
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Confirm password</FormLabel>
              <FormControl>
                <PasswordField
                  placeholder="Re-enter your password"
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
          loadingText="Creating your account…"
        >
          Create account
        </Button>

        <AuthDivider />
        <SocialAuthButtons disabled={isSubmitting} />

        <p className="text-muted-foreground text-center text-sm">
          Already have an account?{' '}
          <Link
            href="/auth/login"
            className="text-foreground font-medium underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </Form>
  );
}
