import type { Metadata } from 'next';
import { KeyRound } from 'lucide-react';
import { AuthCard } from '@/components/auth/auth-card';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';

export const metadata: Metadata = {
  title: 'Forgot password',
  description: 'Request a 6-digit code to reset your password.',
};

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      icon={<KeyRound className="size-5" />}
      title="Forgot your password?"
      description="Enter the email on your account and we'll send you a code to set a new password."
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
