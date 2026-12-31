"use client";

import { useEffect } from "react";

import { useDataStore } from "@/core/data";
import { useProfile } from "@/features/onboarding";

import { useSync } from "../hooks/use-sync";

const DEBOUNCE_MS = 4_000;
const INTERVAL_MS = 5 * 60_000;

/** Background sync. Silent unless the patient explicitly linked a therapist (Mode Terpantau). */
export function AutoSync() {
  const store = useDataStore();
  const { profile } = useProfile();
  const { syncNow, canSync } = useSync();
  const enabled = canSync && !!profile?.remotePatientId;

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void syncNow(), DEBOUNCE_MS);
    };

    schedule();
    window.addEventListener("online", schedule);
    const unsubscribe = store.subscribe(schedule);
    const interval = setInterval(() => void syncNow(), INTERVAL_MS);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("online", schedule);
      unsubscribe();
    };
  }, [enabled, store, syncNow]);

  return null;
}
