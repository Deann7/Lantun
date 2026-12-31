import type { Level, Mood } from "./types";

export interface LevelConfig {
  maxBpm: number;
  defaultBpm: number;
  minSyllables: number;
  maxSyllables: number;
  toleranceMs: number;
  /** Guide volume (0..1) on the patient's turn. */
  guideVolume: number;
}

export const LEVEL_CONFIG: Record<Level, LevelConfig> = {
  A: {
    maxBpm: 70,
    defaultBpm: 60,
    minSyllables: 2,
    maxSyllables: 3,
    toleranceMs: 200,
    guideVolume: 0.5,
  },
  B: {
    maxBpm: 90,
    defaultBpm: 80,
    minSyllables: 3,
    maxSyllables: 5,
    toleranceMs: 150,
    guideVolume: 0.3,
  },
  C: {
    maxBpm: 110,
    defaultBpm: 100,
    minSyllables: 5,
    maxSyllables: Number.POSITIVE_INFINITY,
    toleranceMs: 120,
    guideVolume: 0.1,
  },
};

export const SESSION_MINUTES: Record<Mood, number> = { good: 20, okay: 15, tired: 10 };

export const DOSE = { minMinutes: 20, maxMinutes: 30, daysPerWeek: 5 } as const;

export const MIN_BPM = 30;

export function clampBpm(level: Level, bpm: number): number {
  return Math.min(Math.max(Math.round(bpm), MIN_BPM), LEVEL_CONFIG[level].maxBpm);
}

export const PRACTICE_SPEEDS = [1, 0.75, 0.5] as const;
export type PracticeSpeed = (typeof PRACTICE_SPEEDS)[number];

/**
 * Slows the practice tempo. The guide clips keep their own pitch and length, only the gaps
 * between beats grow, so slowing down never distorts the voice or the sung notes.
 */
export function scaledBpm(level: Level, bpm: number, speed: PracticeSpeed): number {
  return clampBpm(level, bpm * speed);
}

export function syllableCountFitsLevel(level: Level, count: number): boolean {
  const { minSyllables, maxSyllables } = LEVEL_CONFIG[level];
  return count >= minSyllables && count <= maxSyllables;
}

/** An explicit user choice (0..1) always wins over the level default. */
export function resolveGuideVolume(level: Level, override: number | null): number {
  if (override === null) return LEVEL_CONFIG[level].guideVolume;
  return Math.min(Math.max(override, 0), 1);
}

export function sessionMinutes(mood: Mood): number {
  return SESSION_MINUTES[mood];
}
