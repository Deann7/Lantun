import { effectiveClarity } from "./scoring";
import type { AttemptRecord } from "./types";

export interface BoardItem {
  phraseId: string;
  bestAttemptId: string | null;
  pinned: boolean;
  sortOrder: number;
}

/** A phrase is mastered once it was said independently with clear speech and some rhythm. */
export function isMastered(attempt: AttemptRecord): boolean {
  return (
    attempt.support === "independent" &&
    effectiveClarity(attempt) === 2 &&
    attempt.rhythm >= 1
  );
}

function attemptQuality(attempt: AttemptRecord): number {
  return (
    (effectiveClarity(attempt) ?? 0) * 4 + attempt.rhythm * 2 + (attempt.intonation ?? 0)
  );
}

/** Best attempt that has a recording: higher quality first, then the most recent. */
export function pickBestAttempt(
  attempts: readonly AttemptRecord[],
): AttemptRecord | null {
  const candidates = attempts.filter((a) => a.hasRecording && a.support !== "full");
  if (candidates.length === 0) return null;
  return [...candidates].sort(
    (a, b) => attemptQuality(b) - attemptQuality(a) || b.createdAt - a.createdAt,
  )[0]!;
}

/**
 * Builds the phrase board from all attempts: every mastered phrase gets a button that
 * points at its best recording. Existing pin/order choices are preserved.
 */
export function deriveBoardItems(
  attempts: readonly AttemptRecord[],
  existing: readonly BoardItem[],
): BoardItem[] {
  const byPhrase = new Map<string, AttemptRecord[]>();
  for (const a of attempts)
    byPhrase.set(a.phraseId, [...(byPhrase.get(a.phraseId) ?? []), a]);

  const existingById = new Map(existing.map((i) => [i.phraseId, i]));
  const items: BoardItem[] = [];

  for (const [phraseId, list] of byPhrase) {
    const kept = existingById.get(phraseId);
    if (!kept && !list.some(isMastered)) continue;
    items.push({
      phraseId,
      bestAttemptId: pickBestAttempt(list)?.id ?? null,
      pinned: kept?.pinned ?? false,
      sortOrder: kept?.sortOrder ?? existing.length + items.length,
    });
  }

  for (const kept of existing) {
    if (!byPhrase.has(kept.phraseId)) items.push(kept);
  }

  return items.sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || a.sortOrder - b.sortOrder,
  );
}
