'use client';

import { useNow } from '@/hooks/use-now';

/**
 * Counts down to a timestamp.
 *
 * The remaining time is derived from a shared clock rather than stored in state
 * and decremented, so it stays accurate when a background tab throttles timers —
 * a stored counter would drift, a computed deadline cannot.
 *
 * Pass `null` for "not running".
 */
export function useCountdown(targetTimestamp: number | null) {
  const now = useNow();

  // `now === 0` is the server/hydration snapshot: report "not running" until
  // the real clock arrives so the markup matches.
  const secondsLeft =
    targetTimestamp === null || now === 0
      ? 0
      : Math.max(0, Math.ceil((targetTimestamp - now) / 1000));

  return { secondsLeft, isRunning: secondsLeft > 0 };
}
