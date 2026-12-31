"use client";

import { useCallback, useRef, useState } from "react";

import {
  createSupabaseGateway,
  linkPatient,
  runSync,
  type SyncReport,
  useDataStore,
} from "@/core/data";
import { getBrowserClient, useAuth } from "@/features/auth";

export function useSync() {
  const store = useDataStore();
  const auth = useAuth();
  const runningRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [report, setReport] = useState<SyncReport | null>(null);

  const userId = auth.user?.role === "patient" ? auth.user.id : null;

  const syncNow = useCallback(async () => {
    if (!userId || runningRef.current) return null;
    runningRef.current = true;
    setRunning(true);
    try {
      const result = await runSync(
        store,
        createSupabaseGateway(getBrowserClient()),
        userId,
      );
      setReport(result);
      return result;
    } catch {
      return null;
    } finally {
      runningRef.current = false;
      setRunning(false);
    }
  }, [store, userId]);

  const link = useCallback(async () => {
    if (!userId) throw new Error("not-signed-in");
    return linkPatient(store, createSupabaseGateway(getBrowserClient()), userId);
  }, [store, userId]);

  /** Records the caregiver's choice on this device and, when linked, on the server too. */
  const setConsent = useCallback(
    async (granted: boolean) => {
      await store.profile.update({ recordingConsentAt: granted ? Date.now() : null });
      const profile = await store.profile.get();
      if (userId && profile?.remotePatientId) {
        await createSupabaseGateway(getBrowserClient())
          .setRecordingConsent(profile.remotePatientId, granted)
          .catch(() => undefined);
      }
    },
    [store, userId],
  );

  /** Withdraws consent and removes every recording of this patient from the server. */
  const deleteServerRecordings = useCallback(async () => {
    const profile = await store.profile.get();
    if (!userId || !profile?.remotePatientId) return 0;
    const gateway = createSupabaseGateway(getBrowserClient());
    const removed = await gateway.deleteRecordings(profile.remotePatientId);
    await setConsent(false);
    return removed;
  }, [store, userId, setConsent]);

  return {
    auth,
    running,
    report,
    syncNow,
    link,
    setConsent,
    deleteServerRecordings,
    canSync: userId !== null,
  };
}
