'use client';

import { useCallback, useSyncExternalStore } from 'react';

/**
 * A timestamp persisted in `sessionStorage`, read as an external store.
 *
 * Used for OTP resend cooldowns: keeping the deadline outside React means a page
 * refresh cannot be used to skip the wait. `useSyncExternalStore` is the right
 * primitive here — it renders the server snapshot (`null`) during SSR and
 * hydration, then swaps in the stored value, without a setState-in-effect
 * cascade.
 */

const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Also react to writes from another tab.
  window.addEventListener('storage', listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function useStoredDeadline(key: string) {
  // Returns a primitive, so React's snapshot comparison is stable by value.
  const getSnapshot = useCallback(() => {
    const stored = Number(window.sessionStorage.getItem(key));
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  }, [key]);

  const deadline = useSyncExternalStore(subscribe, getSnapshot, () => 0);

  const setDeadline = useCallback(
    (timestamp: number) => {
      window.sessionStorage.setItem(key, String(timestamp));
      notify();
    },
    [key],
  );

  // Returned as-is rather than compared against `Date.now()`, which would be an
  // impure read during render. An elapsed deadline is harmless: `useCountdown`
  // resolves it to zero seconds, so `isRunning` is already false.
  return [deadline > 0 ? deadline : null, setDeadline] as const;
}
