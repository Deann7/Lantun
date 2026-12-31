import type { LocalAttempt, LocalLevelChange, LocalSession } from "@/core/data";
import { effectiveClarity } from "@/core/domain";

const DAY_MS = 86_400_000;

export interface SeriesPoint {
  startedAt: number;
  pct: number;
}

export interface AttemptAverages {
  rhythmPct: number | null;
  intonationPct: number | null;
  clarityPct: number | null;
  independentShare: number | null;
  attempts: number;
}

export interface ProgressStats {
  sessions: number;
  minutes: number;
  activeDays: number;
  avgPct: number | null;
  series: SeriesPoint[];
  averages: AttemptAverages;
  levelChanges: LocalLevelChange[];
}

function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function minutesOf(s: LocalSession): number {
  return Math.max(0, ((s.endedAt ?? s.startedAt) - s.startedAt) / 60_000);
}

function averagePct(values: readonly (number | null | undefined)[]): number | null {
  const present = values.filter((v): v is number => typeof v === "number");
  if (present.length === 0) return null;
  return Math.round((present.reduce((a, b) => a + b, 0) / (present.length * 2)) * 100);
}

export function summarizeAttempts(attempts: readonly LocalAttempt[]): AttemptAverages {
  return {
    rhythmPct: averagePct(attempts.map((a) => a.rhythm)),
    intonationPct: averagePct(attempts.map((a) => a.intonation)),
    clarityPct: averagePct(attempts.map((a) => effectiveClarity(a))),
    independentShare:
      attempts.length === 0
        ? null
        : Math.round(
            (attempts.filter((a) => a.support === "independent").length /
              attempts.length) *
              100,
          ),
    attempts: attempts.length,
  };
}

/** Stats for finished sessions within the last `days` days (default four weeks). */
export function buildProgressStats(
  sessions: readonly LocalSession[],
  attempts: readonly LocalAttempt[],
  levelChanges: readonly LocalLevelChange[],
  now: number,
  days = 28,
): ProgressStats {
  const since = now - days * DAY_MS;
  const finished = sessions.filter((s) => s.endedAt !== null && s.startedAt >= since);
  const ids = new Set(finished.map((s) => s.id));
  const scored = finished.filter((s) => s.scorePct !== null);

  return {
    sessions: finished.length,
    minutes: Math.round(finished.reduce((sum, s) => sum + minutesOf(s), 0)),
    activeDays: new Set(finished.map((s) => startOfDay(s.startedAt))).size,
    avgPct:
      scored.length === 0
        ? null
        : Math.round(
            scored.reduce((sum, s) => sum + (s.scorePct ?? 0), 0) / scored.length,
          ),
    series: scored.map((s) => ({
      startedAt: s.startedAt,
      pct: Math.round(s.scorePct ?? 0),
    })),
    averages: summarizeAttempts(attempts.filter((a) => ids.has(a.sessionId))),
    levelChanges: levelChanges.filter((c) => c.createdAt >= since),
  };
}

export interface WeekDose {
  daysPracticed: number;
  target: number;
  minutes: number;
}

/** Practice in the last seven days against the 5 days/week suggestion. */
export function weekDose(
  sessions: readonly LocalSession[],
  now: number,
  target = 5,
): WeekDose {
  const finished = sessions.filter(
    (s) => s.endedAt !== null && s.startedAt >= now - 7 * DAY_MS,
  );
  return {
    daysPracticed: new Set(finished.map((s) => startOfDay(s.startedAt))).size,
    target,
    minutes: Math.round(finished.reduce((sum, s) => sum + minutesOf(s), 0)),
  };
}
