import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DashboardOverview } from '@/components/dashboard/dashboard-overview';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Overview',
  description: 'Your live session, roles and account status.',
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <DashboardOverview />
    </Suspense>
  );
}
