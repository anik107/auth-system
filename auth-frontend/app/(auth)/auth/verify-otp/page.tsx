import { Suspense } from 'react';
import type { Metadata } from 'next';
import { MailCheck } from 'lucide-react';
import { AuthCard } from '@/components/auth/auth-card';
import { VerifyOtpForm } from '@/components/auth/verify-otp-form';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Verify your email',
  description: 'Enter the 6-digit code we emailed you to activate your account.',
};

function FormFallback() {
  return (
    <div className="grid gap-5">
      <Skeleton className="mx-auto h-5 w-56" />
      <Skeleton className="mx-auto h-12 w-full max-w-xs" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <AuthCard
      icon={<MailCheck className="size-5" />}
      title="Verify your email"
      description="Enter the 6-digit code we sent you. It expires in 10 minutes."
    >
      {/* useSearchParams needs a Suspense boundary to keep the route prerenderable. */}
      <Suspense fallback={<FormFallback />}>
        <VerifyOtpForm />
      </Suspense>
    </AuthCard>
  );
}
