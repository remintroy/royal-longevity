"use client";

import { useEffect, useState } from "react";

export type BookingDataState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "error" };

type CacheEntry = { data: unknown; storedAt: number };

/**
 * Responses kept in memory for this page visit. Moving back through the flow
 * reuses them instead of refetching, so earlier steps appear immediately.
 */
const responseCache = new Map<string, CacheEntry>();

/** Freshness per kind of data: catalogue and team change rarely, slots change quickly. */
export const BOOKING_CACHE_MS = {
  catalogue: 5 * 60_000,
  team: 5 * 60_000,
  dates: 2 * 60_000,
  slots: 60_000,
} as const;

function readFresh<T>(key: string, maxAgeMs: number): T | undefined {
  const entry = responseCache.get(key);
  if (!entry || Date.now() - entry.storedAt > maxAgeMs) return undefined;
  return entry.data as T;
}

/** Drops cached responses whose key starts with `prefix`, e.g. after a failed booking. */
export function forgetBookingResponses(prefix: string) {
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) responseCache.delete(key);
  }
}

/**
 * Loads live availability for `key`. A fresh cached response is returned on the
 * very first render, so a step with cached data never shows a loading state.
 * Data is fetched only when the key changes or the guest retries.
 */
export function useBookingData<T>(key: string, maxAgeMs: number, load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  // A retry is never answered from the cache that just failed.
  const requestId = `${key}#${attempt}`;
  const [settled, setSettled] = useState<{ id: string; state: BookingDataState<T> } | null>(null);

  const cached = attempt === 0 ? readFresh<T>(key, maxAgeMs) : undefined;
  let state: BookingDataState<T>;
  if (settled?.id === requestId) {
    state = settled.state;
  } else if (cached !== undefined) {
    state = { status: "ready", data: cached };
  } else {
    state = { status: "loading" };
  }

  useEffect(() => {
    if (attempt === 0 && readFresh<T>(key, maxAgeMs) !== undefined) return;
    let active = true;
    load()
      .then((data) => {
        responseCache.set(key, { data, storedAt: Date.now() });
        if (active) setSettled({ id: requestId, state: { status: "ready", data } });
      })
      .catch(() => {
        if (active) setSettled({ id: requestId, state: { status: "error" } });
      });
    return () => {
      active = false;
    };
    // `load` is recreated on every render, so the effect is keyed on `key` and
    // `attempt` only. Callers pass an equivalent `load` for the same key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  return {
    state,
    retry: () => setAttempt((count) => count + 1),
  };
}
