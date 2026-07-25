'use client';

import { useSyncExternalStore } from 'react';

/**
 * A shared, ticking clock exposed as an external store.
 *
 * Two reasons this exists instead of `setInterval` + `useState` in each
 * component:
 *
 *  1. `Date.now()` is impure, so reading it during render is not allowed — the
 *     React Compiler would produce stale or inconsistent output. Here the read
 *     happens in the interval callback and render only reads a cached value.
 *  2. Every countdown on the page shares one timer, so they tick in lockstep
 *     rather than drifting apart, and nothing runs when nothing is subscribed.
 */

const TICK_MS = 1000;

let currentTime = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function tick() {
  currentTime = Date.now();
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (timer === null) {
    tick();
    timer = setInterval(tick, TICK_MS);
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const getSnapshot = () => currentTime;

/** Zero on the server, so the first client render matches the server output. */
const getServerSnapshot = () => 0;

/**
 * Current epoch milliseconds, updated once a second.
 * Returns `0` on the server and during the hydration pass.
 */
export function useNow() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
