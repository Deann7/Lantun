import { type Level, LEVELS, type SessionSummary } from "./types";

export const LEVEL_UP_PCT = 80;
export const LEVEL_DOWN_PCT = 50;
export const LEVEL_UP_STREAK = 2;
/** About one phrase of patient turns; shorter sessions say too little to move the level. */
export const MIN_ATTEMPTS_FOR_LEVEL = 4;

export type LevelChangeReason = "auto_up" | "auto_down";

export interface LevelDecision {
  level: Level;
  change: LevelChangeReason | null;
}

function clampLevel(index: number): Level {
  return LEVELS[Math.min(Math.max(index, 0), LEVELS.length - 1)] ?? "A";
}

/** Drops sessions too short to judge, e.g. one abandoned after a single attempt. */
export function sessionsForLeveling<T extends Pick<SessionSummary, "id">>(
  sessions: readonly T[],
  attemptCounts: ReadonlyMap<string, number>,
): T[] {
  return sessions.filter((s) => (attemptCounts.get(s.id) ?? 0) >= MIN_ATTEMPTS_FOR_LEVEL);
}

/**
 * Decides the next level from finished sessions (oldest first). Only the trailing run of
 * sessions played at the current level counts, so a level change starts a fresh streak.
 */
export function decideLevel(
  current: Level,
  sessions: readonly Pick<SessionSummary, "level" | "scorePct">[],
): LevelDecision {
  const run: number[] = [];
  for (let i = sessions.length - 1; i >= 0; i--) {
    const s = sessions[i];
    if (!s || s.level !== current) break;
    if (s.scorePct !== null) run.unshift(s.scorePct);
  }

  const index = LEVELS.indexOf(current);
  const latest = run[run.length - 1];

  if (latest !== undefined && latest < LEVEL_DOWN_PCT) {
    const next = clampLevel(index - 1);
    return { level: next, change: next === current ? null : "auto_down" };
  }

  const recent = run.slice(-LEVEL_UP_STREAK);
  if (recent.length === LEVEL_UP_STREAK && recent.every((pct) => pct >= LEVEL_UP_PCT)) {
    const next = clampLevel(index + 1);
    return { level: next, change: next === current ? null : "auto_up" };
  }

  return { level: current, change: null };
}
