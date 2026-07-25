'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LogOut, Moon, Sun, UserRound } from 'lucide-react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/use-auth';
import { useMounted } from '@/hooks/use-mounted';
import { getInitials } from '@/lib/utils';

export function UserNav() {
  const { user, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();

  const [signingOut, setSigningOut] = useState(false);

  if (!user) {
    return <Skeleton className="size-9 rounded-full" />;
  }

  async function handleLogout() {
    setSigningOut(true);

    try {
      await logout();
    } catch {
      setSigningOut(false);
      toast.error('Sign out failed', {
        description: 'We could not reach the server. Please try again.',
      });
    }
  }

  const isDark = resolvedTheme === 'dark';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="size-9 rounded-full p-0"
          aria-label={`Account menu for ${user.fullName}`}
        >
          <Avatar>
            <AvatarFallback>{getInitials(user.fullName, user.email)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="grid gap-1">
            <p className="truncate text-sm font-medium">{user.fullName}</p>
            <p className="text-muted-foreground truncate text-xs">{user.email}</p>
            <div className="flex flex-wrap gap-1 pt-1">
              {user.roles.map((role) => (
                <Badge key={role} variant="secondary" className="text-[10px]">
                  {role}
                </Badge>
              ))}
            </div>
          </div>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem asChild>
          <Link href="/dashboard/profile">
            <UserRound aria-hidden="true" />
            Profile
          </Link>
        </DropdownMenuItem>

        {mounted ? (
          <DropdownMenuItem
            onSelect={(event) => {
              // Keep the menu open so the theme change is visible in place.
              event.preventDefault();
              setTheme(isDark ? 'light' : 'dark');
            }}
          >
            {isDark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            {isDark ? 'Light theme' : 'Dark theme'}
          </DropdownMenuItem>
        ) : null}

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={signingOut}
          onSelect={(event) => {
            event.preventDefault();
            void handleLogout();
          }}
        >
          <LogOut aria-hidden="true" />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
