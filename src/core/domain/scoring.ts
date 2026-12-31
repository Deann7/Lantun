import { LEVEL_CONFIG } from "./levels";
import type { AttemptScores, GuidePitch, Level, PitchFrame, Score } from "./types";

export const MAX_POINTS_PER_SCORE = 2;
export const MIN_VOICED_RATIO = 0.5;
const DIRECTION_THRESHOLD_SEMITONES = 1;

function ratioToScore(ratio: number): Score {
  if (ratio >= 0.8) return 2;
  if (ratio >= 0.5) return 1;
  return 0;
}

export interface RhythmResult {
  hits: number;
  beats: number;
  score: Score;
}

/** Matches each beat to its nearest unused tap (after removing the device latency). */
export function scoreRhythm(
  beatTimesMs: readonly number[],
  tapTimesMs: readonly number[],
  latencyMs: number,
  level: Level,
): RhythmResult {
  const tolerance = LEVEL_CONFIG[level].toleranceMs;
  const taps = tapTimesMs.map((t) => t - latencyMs);
  const used = new Set<number>();
  let hits = 0;

  for (const beat of beatTimesMs) {
    let best = -1;
    let bestDiff = Number.POSITIVE_INFINITY;
    taps.forEach((tap, i) => {
      if (used.has(i)) return;
      const diff = Math.abs(tap - beat);
      if (diff <= tolerance && diff < bestDiff) {
        best = i;
        bestDiff = diff;
      }
    });
    if (best >= 0) {
      used.add(best);
      hits += 1;
    }
  }

  const beats = beatTimesMs.length;
  return { hits, beats, score: beats === 0 ? 0 : ratioToScore(hits / beats) };
}

export function hzToSemitones(hz: number, refHz: number): number {
  return 12 * Math.log2(hz / refHz);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const value =
    sorted.length % 2 ? sorted[mid] : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  return value ?? 0;
}

type Direction = -1 | 0 | 1;

function directionOf(delta: number): Direction {
  if (delta > DIRECTION_THRESHOLD_SEMITONES) return 1;
  if (delta < -DIRECTION_THRESHOLD_SEMITONES) return -1;
  return 0;
}

export interface IntonationInput {
  contour: readonly PitchFrame[];
  windows: readonly { startMs: number; endMs: number }[];
  targetPitches: readonly GuidePitch[];
}

/**
 * Compares the direction of pitch change between consecutive syllables with the
 * target pattern. Uses semitones relative to the speaker's own median, never absolute pitch.
 * Returns null when too little of the performance was voiced.
 */
export function scoreIntonation({
  contour,
  windows,
  targetPitches,
}: IntonationInput): Score | null {
  const first = windows[0];
  const last = windows[windows.length - 1];
  if (!first || !last || windows.length < 2) return null;

  const inRange = contour.filter((f) => f.tMs >= first.startMs && f.tMs <= last.endMs);
  if (inRange.length === 0) return null;
  const voiced = inRange.filter((f): f is PitchFrame & { hz: number } => f.hz !== null);
  if (voiced.length / inRange.length < MIN_VOICED_RATIO) return null;

  const refHz = median(voiced.map((f) => f.hz));
  const perSyllable = windows.map((w) => {
    const frames = voiced.filter((f) => f.tMs >= w.startMs && f.tMs < w.endMs);
    return frames.length >= 2
      ? median(frames.map((f) => hzToSemitones(f.hz, refHz)))
      : null;
  });

  let compared = 0;
  let matched = 0;
  for (let i = 0; i < perSyllable.length - 1; i++) {
    const a = perSyllable[i];
    const b = perSyllable[i + 1];
    const ta = targetPitches[i];
    const tb = targetPitches[i + 1];
    if (a == null || b == null || !ta || !tb) continue;
    const target: Direction = ta === tb ? 0 : tb === "high" ? 1 : -1;
    compared += 1;
    if (directionOf(b - a) === target) matched += 1;
  }

  return compared === 0 ? null : ratioToScore(matched / compared);
}

export function effectiveClarity(scores: AttemptScores): Score | null {
  return scores.therapistClarity ?? scores.clarity;
}

/** Earned / max points across attempts, ignoring null scores. Returns 0..100 or null. */
export function sessionPercent(attempts: readonly AttemptScores[]): number | null {
  let earned = 0;
  let max = 0;
  for (const attempt of attempts) {
    for (const score of [attempt.rhythm, attempt.intonation, effectiveClarity(attempt)]) {
      if (score === null || score === undefined) continue;
      earned += score;
      max += MAX_POINTS_PER_SCORE;
    }
  }
  return max === 0 ? null : Math.round((earned / max) * 10_000) / 100;
}
