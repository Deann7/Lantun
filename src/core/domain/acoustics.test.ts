import { describe, expect, it } from "vitest";

import { analyzeAttempt } from "./acoustics";
import type { PitchFrame } from "./types";

const STEP = 30;

/** Builds frames at 30 ms: loud inside the given [from, to) ranges (ms), quiet elsewhere. */
function frames(totalMs: number, loud: [number, number][], level = 0.2): PitchFrame[] {
  const result: PitchFrame[] = [];
  for (let t = 0; t < totalMs; t += STEP) {
    const on = loud.some(([from, to]) => t >= from && t < to);
    result.push({ tMs: t, hz: on ? 220 : null, rms: on ? level : 0.002 });
  }
  return result;
}

describe("analyzeAttempt", () => {
  it("counts separate sounds, speaking time and pauses", () => {
    const m = analyzeAttempt(
      frames(4000, [
        [1000, 1600],
        [2000, 2600],
      ]),
      [1000, 2000],
    );
    expect(m).toMatchObject({ onsets: 2, expectedSyllables: 2, completeness: 1 });
    expect(m?.speakingMs).toBeGreaterThan(1000);
    expect(m?.longestPauseMs).toBeGreaterThan(300);
    expect(m?.onsetOffsetMs).toBeLessThan(60);
  });

  it("reports an incomplete attempt without inventing missing sounds", () => {
    const m = analyzeAttempt(frames(4000, [[1000, 1600]]), [1000, 2000, 3000]);
    expect(m?.onsets).toBe(1);
    expect(m?.completeness).toBeCloseTo(1 / 3);
  });

  it("caps completeness at 1 when more sounds than syllables are heard", () => {
    const m = analyzeAttempt(
      frames(4000, [
        [500, 800],
        [1200, 1500],
        [2000, 2300],
      ]),
      [500, 1200],
    );
    expect(m?.completeness).toBe(1);
  });

  it("bridges tiny gaps and ignores very short blips", () => {
    const m = analyzeAttempt(
      frames(3000, [
        [1000, 1300],
        [1360, 1700],
        [2500, 2530],
      ]),
      [1000],
    );
    expect(m?.onsets).toBe(1);
  });

  it("ignores constant background noise", () => {
    const noise = frames(3000, [[0, 3000]], 0.004);
    expect(analyzeAttempt(noise, [1000, 2000])?.onsets).toBe(0);
  });

  it("falls back to voiced frames when no energy was recorded", () => {
    const voiced = frames(3000, [[1000, 1500]]).map(({ tMs, hz }) => ({ tMs, hz }));
    expect(analyzeAttempt(voiced, [1000])?.onsets).toBe(1);
  });

  it("returns null when there is too little data", () => {
    expect(analyzeAttempt(frames(120, [[0, 120]]), [0])).toBeNull();
    expect(analyzeAttempt([], [0])).toBeNull();
  });
});
