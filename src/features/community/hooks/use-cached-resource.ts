"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { isSupabaseConfigured } from "@/core";

export interface CachedResource<T> {
  data: T | undefined;
  loading: boolean;
  /** True when the live request failed and `data` comes from this device. */
  offline: boolean;
  failed: boolean;
  notConfigured: boolean;
  reload: () => void;
}

interface Settled<T> {
  key: string;
  attempt: number;
  data: T | undefined;
  failed: boolean;
  fromCache: boolean;
}

interface Options<T> {
  key: string;
  fetchLive: () => Promise<T | null>;
  readCache: () => Promise<T | undefined>;
  writeCache: (value: T) => Promise<void>;
}

/** Stale-while-revalidate: shows the saved copy first, then replaces it with live data. */
export function useCachedResource<T>(options: Options<T>): CachedResource<T> {
  const { key } = options;
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const notConfigured = !isSupabaseConfigured();
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  useEffect(() => {
    if (notConfigured) return;
    let active = true;
    const current = optionsRef.current;

    const cached = current
      .readCache()
      .catch(() => undefined)
      .then((value) => {
        if (active && value !== undefined) {
          setSettled((prev) =>
            prev && prev.key === key && prev.attempt === attempt && !prev.fromCache
              ? prev
              : { key, attempt, data: value, failed: false, fromCache: true },
          );
        }
        return value;
      });

    current
      .fetchLive()
      .then(async (live) => {
        if (!active) return;
        setSettled({
          key,
          attempt,
          data: live ?? undefined,
          failed: false,
          fromCache: false,
        });
        if (live) await current.writeCache(live).catch(() => undefined);
      })
      .catch(async () => {
        const fallback = await cached;
        if (active) {
          setSettled({
            key,
            attempt,
            data: fallback,
            failed: true,
            fromCache: fallback !== undefined,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [key, attempt, notConfigured]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const ready = settled !== null && settled.key === key;

  return {
    data: ready ? settled.data : undefined,
    loading: !notConfigured && !ready,
    offline: ready && settled.failed && settled.fromCache,
    failed: ready && settled.failed && settled.data === undefined,
    notConfigured,
    reload,
  };
}
