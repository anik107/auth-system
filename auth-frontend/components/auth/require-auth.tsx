'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';

/**
 * Client-side companion to `middleware.ts`.
 *
 * The middleware already stops unauthenticated visitors from being served the
 * dashboard HTML. This covers what it cannot see: a session that dies *while*
 * the user sits on the page — the refresh cookie is gone or rotation failed —
 * with no navigation to re-trigger the middleware.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isLoading || isAuthenticated) return;

    const next = encodeURIComponent(pathname);
    router.replace(`/auth/login?reason=session-expired&next=${next}`);
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading) {
    return (
      <div
        className="flex min-h-[60vh] items-center justify-center"
        role="status"
        aria-live="polite"
      >
        <Loader2 className="text-muted-foreground size-6 animate-spin" aria-hidden="true" />
        <span className="sr-only">Restoring your session…</span>
      </div>
    );
  }

  // Render nothing during the redirect rather than flashing protected chrome.
  if (!isAuthenticated) return null;

  return <>{children}</>;
}
