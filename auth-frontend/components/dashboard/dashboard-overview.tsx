'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowRight, BadgeCheck, Lock, ShieldCheck, ShieldX } from 'lucide-react';
import { RoleGuard } from '@/components/auth/role-guard';
import { SessionPanel } from '@/components/dashboard/session-panel';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/use-auth';

export function DashboardOverview() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const denied = searchParams.get('denied');

  // The middleware redirects here with `?denied=` when a role check fails.
  useEffect(() => {
    if (!denied) return;

    toast.error('Access denied', {
      description: `You do not have the role required to view ${denied}.`,
    });
  }, [denied]);

  if (!user) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const firstName = user.fullName.split(' ')[0] ?? user.fullName;

  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {firstName}</h1>
        <p className="text-muted-foreground text-sm">
          You are signed in as <span className="text-foreground font-medium">{user.email}</span>
          {' via '}
          <span className="text-foreground font-medium">
            {user.provider === 'LOCAL' ? 'email and password' : user.provider}
          </span>
          .
        </p>
      </header>

      {denied ? (
        <Alert variant="destructive">
          <ShieldX aria-hidden="true" />
          <AlertTitle>Access denied</AlertTitle>
          <AlertDescription>
            <p>
              <code className="font-mono text-xs">{denied}</code> requires a role your account
              does not have. Your current roles are {user.roles.join(', ')}.
            </p>
          </AlertDescription>
        </Alert>
      ) : null}

      <SessionPanel />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BadgeCheck className="text-primary size-4" aria-hidden="true" />
              Account status
            </CardTitle>
            <CardDescription>Verified directly against the backend.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <Row label="Email verified">
              <Badge variant={user.isEmailVerified ? 'success' : 'warning'}>
                {user.isEmailVerified ? 'Verified' : 'Pending'}
              </Badge>
            </Row>
            <Row label="Sign-in method">
              <Badge variant="secondary">{user.provider}</Badge>
            </Row>
            <Row label="Roles">
              <div className="flex flex-wrap justify-end gap-1">
                {user.roles.map((role) => (
                  <Badge key={role} variant="outline">
                    {role}
                  </Badge>
                ))}
              </div>
            </Row>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="text-primary size-4" aria-hidden="true" />
              What you can access
            </CardTitle>
            <CardDescription>Rendered by the role guard, enforced by the API.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <RoleGuard
              roles={['ADMIN']}
              fallback={
                <p className="text-muted-foreground text-sm">
                  Administrator tools are hidden for your role.
                </p>
              }
            >
              <div className="grid gap-3">
                <p className="text-sm">You have full administrator access.</p>
                <Button asChild variant="outline" size="sm" className="w-fit">
                  <Link href="/dashboard/admin">
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    Open admin area
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </RoleGuard>

            <RoleGuard roles={['ADMIN', 'MANAGER']}>
              <p className="text-sm">
                You can review team activity — visible to <strong>ADMIN</strong> and{' '}
                <strong>MANAGER</strong>.
              </p>
            </RoleGuard>

            <p className="text-muted-foreground text-sm">
              Everyone signed in can manage their own profile and sessions.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}
