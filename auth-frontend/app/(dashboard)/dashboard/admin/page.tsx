import type { Metadata } from 'next';
import { Lock, ShieldCheck, Users } from 'lucide-react';
import { RoleGuard } from '@/components/auth/role-guard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = {
  title: 'Admin',
  description: 'Administrator-only area, gated by middleware and the role guard.',
};

/**
 * Two independent gates protect this page:
 *
 *  1. `middleware.ts` checks the roles cookie at the edge, so a non-admin is
 *     redirected before any of this HTML is generated.
 *  2. `RoleGuard` re-checks against the access token after hydration, which
 *     covers a role that changed mid-session.
 *
 * Neither is a security boundary on its own — the page shows no privileged data.
 * Anything genuinely sensitive must come from an endpoint behind
 * `auth-backend`'s `@Roles('ADMIN')` guard, which verifies the signed token.
 */
export default function AdminPage() {
  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-primary size-5" aria-hidden="true" />
          <h1 className="text-2xl font-semibold tracking-tight">Admin area</h1>
        </div>
        <p className="text-muted-foreground text-sm">
          Restricted to accounts holding the <strong>ADMIN</strong> role.
        </p>
      </header>

      <RoleGuard
        roles={['ADMIN']}
        loadingFallback={<Skeleton className="h-40 w-full" />}
        fallback={
          <Alert variant="destructive">
            <Lock aria-hidden="true" />
            <AlertTitle>Administrators only</AlertTitle>
            <AlertDescription>
              <p>Your account does not hold the ADMIN role.</p>
            </AlertDescription>
          </Alert>
        }
      >
        <Card>
          <CardHeader>
            <CardTitle>Administrator controls</CardTitle>
            <CardDescription>
              Visible because your access token carries the ADMIN role.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground grid gap-2 text-sm">
            <p>
              This panel is rendered by{' '}
              <code className="font-mono text-xs">
                &lt;RoleGuard roles=&#123;[&apos;ADMIN&apos;]&#125;&gt;
              </code>
              , reached only after <code className="font-mono text-xs">middleware.ts</code>{' '}
              allowed the navigation.
            </p>
            <p>
              Wire real administrator data in here from an endpoint decorated with{' '}
              <code className="font-mono text-xs">@Roles(Role.ADMIN)</code> so the server, not the
              browser, decides who may read it.
            </p>
          </CardContent>
        </Card>
      </RoleGuard>

      <RoleGuard
        roles={['ADMIN', 'MANAGER']}
        fallback={null}
        loadingFallback={<Skeleton className="h-32 w-full" />}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="text-primary size-4" aria-hidden="true" />
              Team oversight
            </CardTitle>
            <CardDescription>
              Shown to <strong>ADMIN</strong> or <strong>MANAGER</strong> — the same guard with a
              wider role list.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            <p>
              One component covers both cases:{' '}
              <code className="font-mono text-xs">
                roles=&#123;[&apos;ADMIN&apos;, &apos;MANAGER&apos;]&#125;
              </code>{' '}
              matches any listed role, and <code className="font-mono text-xs">requireAll</code>{' '}
              switches it to requiring every one.
            </p>
          </CardContent>
        </Card>
      </RoleGuard>
    </div>
  );
}
