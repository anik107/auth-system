import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LogIn } from 'lucide-react';
import { AuthCard } from '@/components/auth/auth-card';
import { LoginForm } from '@/components/auth/login-form';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in with your email and password, or continue with Google or GitHub.',
};

function FormFallback() {
  return (
    <div className="grid gap-5">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthCard
      icon={<LogIn className="size-5" />}
      title="Welcome back"
      description="Sign in to continue to your dashboard."
    >
      <Suspense fallback={<FormFallback />}>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
