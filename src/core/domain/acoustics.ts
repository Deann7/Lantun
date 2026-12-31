import type { PitchFrame } from "./types";

/**
 * Experimental, purely acoustic measures of one spoken or sung attempt. They describe what the
 * microphone heard (how many separate sounds, how long, how long the pauses were), not whether
 * words were pronounced correctly, and they have not been clinically validated.
 */
export interface AcousticMetrics {
  version: 1;
  /** Time with sound above the noise level. */
  speakingMs: number;
  /** Separate sounds heard; legato syllables can merge, so this may undercount. */
  onsets: number;
  expectedSyllables: number;
  /** Sounds heard against syllables expected, capped at 1. */
  completeness: number;
  /** Longest silence between the first and the last sound. */
  longestPauseMs: number;
  /** Median distance between a heard onset and the nearest expected beat; null without onsets. */
  onsetOffsetMs: number | null;
}

const MIN_FRAMES = 8;
const MIN_ABSOLUTE_LEVEL = 0.015;
const MERGE_GAP_MS = 90;
const MIN_SEGMENT_MS = 70;

function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.floor(p * sorted.length));
  return sorted[index] ?? 0;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

interface Segment {
  startMs: number;
  endMs: number;
}

function activeSegments(frames: readonly PitchFrame[], frameMs: number): Segment[] {
  const hasEnergy = frames.every((f) => typeof f.rms === "number");
  const level = (f: PitchFrame) => (hasEnergy ? (f.rms ?? 0) : f.hz === null ? 0 : 1);

  let threshold = 0.5;
  if (hasEnergy) {
    const sorted = frames.map(level).sort((a, b) => a - b);
    const floor = percentile(sorted, 0.1);
    const peak = percentile(sorted, 0.95);
    threshold = Math.max(MIN_ABSOLUTE_LEVEL, floor * 3, peak * 0.2);
  }

  const raw: Segment[] = [];
  let start: number | null = null;
  let last = 0;
  for (const f of frames) {
    if (level(f) > threshold) {
      if (start === null) start = f.tMs;
      last = f.tMs + frameMs;
    } else if (start !== null) {
      raw.push({ startMs: start, endMs: last });
      start = null;
    }
  }
  if (start !== null) raw.push({ startMs: start, endMs: last });

  const merged: Segment[] = [];
  for (const seg of raw) {
    const prev = merged[merged.length - 1];
    if (prev && seg.startMs - prev.endMs < MERGE_GAP_MS) prev.endMs = seg.endMs;
    else merged.push({ ...seg });
  }
  return merged.filter((s) => s.endMs - s.startMs >= MIN_SEGMENT_MS);
}

/**
 * Measures an attempt from its microphone frames. Returns null when there is too little data to
 * say anything (no microphone, or a recording that is only a few frames long).
 */
export function analyzeAttempt(
  frames: readonly PitchFrame[],
  expectedBeatsMs: readonly number[],
): AcousticMetrics | null {
  if (frames.length < MIN_FRAMES) return null;
  const sorted = [...frames].sort((a, b) => a.tMs - b.tMs);
  const gaps = sorted.slice(1).map((f, i) => f.tMs - (sorted[i]?.tMs ?? 0));
  const frameMs = Math.max(10, Math.round(median(gaps)));

  const segments = activeSegments(sorted, frameMs);
  const expected = expectedBeatsMs.length;
  const onsetOffsets = segments.map((s) =>
    expectedBeatsMs.reduce(
      (best, beat) => Math.min(best, Math.abs(s.startMs - beat)),
      Infinity,
    ),
  );
  const pauses = segments.slice(1).map((s, i) => s.startMs - (segments[i]?.endMs ?? 0));

  return {
    version: 1,
    speakingMs: Math.round(segments.reduce((sum, s) => sum + (s.endMs - s.startMs), 0)),
    onsets: segments.length,
    expectedSyllables: expected,
    completeness: expected === 0 ? 0 : Math.min(1, segments.length / expected),
    longestPauseMs: Math.round(pauses.length === 0 ? 0 : Math.max(...pauses)),
    onsetOffsetMs: onsetOffsets.length === 0 ? null : Math.round(median(onsetOffsets)),
  };
}
