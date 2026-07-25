import type { Metadata } from 'next';
import { UserPlus } from 'lucide-react';
import { AuthCard } from '@/components/auth/auth-card';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = {
  title: 'Create an account',
  description: 'Register for an account and verify your email with a 6-digit code.',
};

export default function RegisterPage() {
  return (
    <AuthCard
      icon={<UserPlus className="size-5" />}
      title="Create your account"
      description="Set up an account with your email, or continue with a provider you already use."
    >
      <RegisterForm />
    </AuthCard>
  );
}
