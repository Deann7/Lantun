import { sessionPercent } from "@/core/domain";

import type { LantunStore } from "./repositories";

export const STALE_SESSION_MS = 6 * 60 * 60_000;

/**
 * Finishes sessions that were never closed (app killed, battery died, tab crashed). Without an
 * end time they are skipped by sync and by progress, and their attempts would be lost.
 * Level decisions are not re-run here; only the session itself is closed.
 */
export async function closeStaleSessions(
  store: LantunStore,
  now: number = Date.now(),
  maxAgeMs: number = STALE_SESSION_MS,
): Promise<number> {
  const stale = (await store.sessions.list()).filter(
    (s) => s.endedAt === null && now - s.startedAt >= maxAgeMs,
  );
  for (const session of stale) {
    const attempts = await store.attempts.listBySession(session.id);
    const last = attempts[attempts.length - 1];
    await store.sessions.update(session.id, {
      endedAt: last ? last.createdAt : session.startedAt,
      scorePct: sessionPercent(attempts),
    });
  }
  return stale.length;
}

/** Asks the browser not to evict local recordings and scores under storage pressure. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return false;
  try {
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}
