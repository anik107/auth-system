import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LockKeyhole } from 'lucide-react';
import { AuthCard } from '@/components/auth/auth-card';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Reset password',
  description: 'Set a new password using the 6-digit code we emailed you.',
};

function FormFallback() {
  return (
    <div className="grid gap-5">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="mx-auto h-12 w-full max-w-xs" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthCard
      icon={<LockKeyhole className="size-5" />}
      title="Set a new password"
      description="Enter the code we emailed you along with your new password."
    >
      <Suspense fallback={<FormFallback />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthCard>
  );
}
