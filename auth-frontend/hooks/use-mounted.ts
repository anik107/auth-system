'use client';

import { useSyncExternalStore } from 'react';

/** Nothing to subscribe to — the value flips once, at hydration, and stays. */
const subscribe = () => () => {};

/**
 * True only after hydration. Used to defer rendering anything whose value
 * differs between server and client — the resolved theme, a live countdown —
 * which would otherwise trip a hydration mismatch.
 *
 * Implemented with `useSyncExternalStore` rather than the older
 * `useState(false)` + `useEffect(() => setMounted(true))` pattern: React reads
 * the server snapshot while rendering on the server and during hydration, then
 * swaps to the client snapshot, with no cascading render from a setState.
 */
export function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true, // client
    () => false, // server + first hydration pass
  );
}
