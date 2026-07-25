'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AlertCircle, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { toApiError } from '@/lib/api/errors';
import { getInitials } from '@/lib/utils';
import type { UserProfile } from '@/types/auth';

/**
 * Reads the profile from `GET /auth/me` on every mount rather than trusting the
 * copy in the store. That exercises the full authenticated path end to end —
 * bearer token attached by the request interceptor, and a 401 transparently
 * recovered by the silent-refresh interceptor — and it means a role changed
 * server-side shows up here without a re-login.
 */
export function ProfileView() {
  const { user, refreshUser, logout } = useAuth();

  const [profile, setProfile] = useState<UserProfile | null>(user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  /** Manual reload, triggered by the button. */
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setProfile(await refreshUser());
    } catch (caught) {
      setError(toApiError(caught).message);
    } finally {
      setLoading(false);
    }
  }, [refreshUser]);

  // Initial load. State is only touched from the async callbacks — never
  // synchronously in the effect body — and a `cancelled` flag stops a late
  // response from writing into an unmounted component.
  useEffect(() => {
    let cancelled = false;

    refreshUser()
      .then((profileData) => {
        if (cancelled) return;
        setProfile(profileData);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(toApiError(caught).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshUser]);

  async function handleGlobalSignOut() {
    setSigningOut(true);

    try {
      // The backend revokes every refresh token for the user, so all other
      // devices lose access the next time they try to rotate.
      await logout();
    } catch {
      setSigningOut(false);
      toast.error('Sign out failed', { description: 'Please try again in a moment.' });
    }
  }

  if (loading && !profile) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <header className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="text-muted-foreground text-sm">
          Loaded live from <code className="font-mono text-xs">GET /auth/me</code> using your
          in-memory access token.
        </p>
      </header>

      {error ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Could not load your profile</AlertTitle>
          <AlertDescription>
            <p>{error}</p>
          </AlertDescription>
        </Alert>
      ) : null}

      {profile ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar className="size-14">
                  <AvatarFallback className="text-base">
                    {getInitials(profile.fullName, profile.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid gap-1">
                  <CardTitle className="text-lg">{profile.fullName}</CardTitle>
                  <CardDescription>{profile.email}</CardDescription>
                </div>
              </div>

              <Button variant="outline" size="sm" onClick={() => void load()} loading={loading}>
                <RefreshCw className="size-4" aria-hidden="true" />
                Reload
              </Button>
            </div>
          </CardHeader>

          <CardContent className="grid gap-4">
            <Separator />
            <Field label="User ID" value={<code className="font-mono text-xs">{profile.id}</code>} />
            <Field
              label="Email verified"
              value={
                <Badge variant={profile.isEmailVerified ? 'success' : 'warning'}>
                  {profile.isEmailVerified ? 'Verified' : 'Pending'}
                </Badge>
              }
            />
            <Field label="Sign-in provider" value={<Badge variant="secondary">{profile.provider}</Badge>} />
            <Field
              label="Roles"
              value={
                <div className="flex flex-wrap justify-end gap-1">
                  {profile.roles.map((role) => (
                    <Badge key={role} variant="outline">
                      {role}
                    </Badge>
                  ))}
                </div>
              }
            />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="text-destructive size-4" aria-hidden="true" />
            Sessions
          </CardTitle>
          <CardDescription>
            Signing out revokes every refresh token on your account, on all devices.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="destructive">
                <LogOut className="size-4" aria-hidden="true" />
                Sign out of all sessions
              </Button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle>Sign out everywhere?</DialogTitle>
                <DialogDescription>
                  Every device signed in to this account will need to sign in again. This cannot
                  be undone.
                </DialogDescription>
              </DialogHeader>

              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button
                  variant="destructive"
                  loading={signingOut}
                  loadingText="Signing out…"
                  onClick={() => void handleGlobalSignOut()}
                >
                  Sign out everywhere
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      {value}
    </div>
  );
}
