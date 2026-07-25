'use client';

import { CheckCircle2, KeyRound, RefreshCw, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { refreshSession } from '@/lib/api/session';
import { getTokenExpiry } from '@/lib/jwt';
import { useAuthStore } from '@/lib/store/auth-store';
import { useMounted } from '@/hooks/use-mounted';
import { useNow } from '@/hooks/use-now';
import { cn, formatDuration, formatDurationSpoken } from '@/lib/utils';

/**
 * Makes the invisible visible: the access token's remaining life, when it will
 * rotate, and how many times it already has.
 *
 * This exists to be verifiable — leave the tab open and you should see the
 * countdown reset without a single failed request, because `AuthProvider`
 * rotates a minute before expiry rather than waiting for a 401.
 */
export function SessionPanel() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isRefreshing = useAuthStore((state) => state.isRefreshing);
  const rotationCount = useAuthStore((state) => state.rotationCount);
  const lastRefreshedAt = useAuthStore((state) => state.lastRefreshedAt);

  const mounted = useMounted();
  // Shared clock: one interval drives every countdown on the page.
  const now = useNow();

  const expiresAt = getTokenExpiry(accessToken);
  const secondsLeft =
    expiresAt === null || now === 0 ? 0 : Math.max(0, Math.round((expiresAt - now) / 1000));

  // AuthProvider schedules the rotation 60s before expiry.
  const secondsUntilRotation = Math.max(0, secondsLeft - 60);
  const isExpiringSoon = secondsLeft > 0 && secondsLeft <= 60;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid gap-1.5">
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="text-primary size-4" aria-hidden="true" />
              Live session
            </CardTitle>
            <CardDescription>
              Access token held in memory only. Refresh token stored in an httpOnly cookie.
            </CardDescription>
          </div>

          <Badge
            variant={isRefreshing ? 'warning' : 'success'}
            className="gap-1.5"
            aria-live="polite"
          >
            {isRefreshing ? (
              <>
                <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
                Rotating…
              </>
            ) : (
              <>
                <CheckCircle2 className="size-3" aria-hidden="true" />
                Active
              </>
            )}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat
            icon={<Timer className="size-4" aria-hidden="true" />}
            label="Access token expires in"
            value={mounted ? formatDuration(secondsLeft) : '—'}
            spokenValue={mounted ? formatDurationSpoken(secondsLeft) : undefined}
            emphasis={isExpiringSoon}
          />
          <Stat
            icon={<RefreshCw className="size-4" aria-hidden="true" />}
            label="Auto-rotates in"
            value={mounted ? formatDuration(secondsUntilRotation) : '—'}
            spokenValue={mounted ? formatDurationSpoken(secondsUntilRotation) : undefined}
          />
          <Stat
            icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
            label="Rotations this session"
            value={String(rotationCount)}
          />
        </div>

        <Separator />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-xs">
            {mounted && lastRefreshedAt
              ? `Token last issued at ${new Date(lastRefreshedAt).toLocaleTimeString()}.`
              : 'Waiting for the first token…'}
          </p>

          <Button
            variant="outline"
            size="sm"
            loading={isRefreshing}
            loadingText="Rotating…"
            onClick={() => void refreshSession()}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Rotate now
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({
  icon,
  label,
  value,
  spokenValue,
  emphasis,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  spokenValue?: string;
  emphasis?: boolean;
}) {
  return (
    <div className="bg-muted/40 grid gap-1.5 rounded-lg border p-3">
      <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
        {icon}
        <span>{label}</span>
      </div>
      <p
        className={cn(
          'font-mono text-xl font-semibold tabular-nums transition-colors',
          emphasis && 'text-warning',
        )}
      >
        <span aria-hidden={spokenValue ? 'true' : undefined}>{value}</span>
        {spokenValue ? <span className="sr-only">{spokenValue}</span> : null}
      </p>
    </div>
  );
}
