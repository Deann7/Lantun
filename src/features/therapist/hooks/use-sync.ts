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

  return { auth, running, report, syncNow, link, canSync: userId !== null };
}
