'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { oauthUrl } from '@/lib/api/client';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.73.5.99 5.24.99 11.51c0 4.87 3.16 9 7.54 10.46.55.1.75-.24.75-.53 0-.26-.01-1.13-.02-2.05-3.07.67-3.72-1.3-3.72-1.3-.5-1.28-1.23-1.62-1.23-1.62-1-.69.08-.67.08-.67 1.11.08 1.69 1.14 1.69 1.14.99 1.69 2.59 1.2 3.22.92.1-.72.39-1.2.7-1.48-2.45-.28-5.03-1.23-5.03-5.47 0-1.21.43-2.2 1.14-2.97-.11-.28-.5-1.4.11-2.92 0 0 .93-.3 3.05 1.14a10.5 10.5 0 0 1 5.56 0c2.12-1.44 3.05-1.14 3.05-1.14.61 1.52.22 2.64.11 2.92.71.77 1.14 1.76 1.14 2.97 0 4.25-2.59 5.19-5.05 5.46.4.34.75 1.02.75 2.06 0 1.49-.01 2.69-.01 3.05 0 .3.2.64.76.53a10.53 10.53 0 0 0 7.53-10.46C23.01 5.24 18.27.5 12 .5Z" />
    </svg>
  );
}

/**
 * SSO entry points.
 *
 * These must be **full-page navigations**, not XHR: the backend answers with a
 * 302 to Google/GitHub, and a fetch would follow that redirect inside the
 * XHR — the user would never see the consent screen and the flow would die on a
 * CORS error. `window.location.assign` is the correct primitive here.
 *
 * The round trip ends at `app/oauth/callback/route.ts`, which turns the returned
 * tokens into a cookie server-side.
 */
export function SocialAuthButtons({ disabled }: { disabled?: boolean }) {
  const [pending, setPending] = useState<'google' | 'github' | null>(null);

  function startOAuth(provider: 'google' | 'github') {
    setPending(provider);
    window.location.assign(oauthUrl(provider));
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Button
        variant="outline"
        onClick={() => startOAuth('google')}
        loading={pending === 'google'}
        loadingText="Redirecting…"
        disabled={disabled || pending !== null}
      >
        <GoogleIcon />
        Google
      </Button>

      <Button
        variant="outline"
        onClick={() => startOAuth('github')}
        loading={pending === 'github'}
        loadingText="Redirecting…"
        disabled={disabled || pending !== null}
      >
        <GitHubIcon />
        GitHub
      </Button>
    </div>
  );
}

/** "or continue with" rule, with the label kept out of the accessibility tree. */
export function AuthDivider({ label = 'or continue with' }: { label?: string }) {
  return (
    <div className="relative" role="separator" aria-orientation="horizontal">
      <div className="absolute inset-0 flex items-center" aria-hidden="true">
        <span className="border-border w-full border-t" />
      </div>
      <div className="relative flex justify-center">
        <span className="bg-card text-muted-foreground px-3 text-xs uppercase tracking-wide">
          {label}
        </span>
      </div>
    </div>
  );
}
