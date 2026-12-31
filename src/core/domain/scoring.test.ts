import { describe, expect, it } from "vitest";

import {
  beatTimesMs,
  buildSyllablePlan,
  stressedIndicesOfWords,
  syllableWindows,
} from "./mit";
import { scoreIntonation, scoreRhythm, sessionPercent } from "./scoring";
import type { Phrase, PitchFrame } from "./types";

const phrase: Phrase = {
  id: "t",
  text: "Saya lapar",
  words: [
    ["sa", "ya"],
    ["la", "par"],
  ],
  syllables: ["sa", "ya", "la", "par"],
  stressIndices: [0, 2],
  category: "needs",
  functional: true,
  level: "B",
};

describe("scoreRhythm", () => {
  const beats = [1000, 1500, 2000, 2500];

  it("scores 2 when taps land within tolerance", () => {
    expect(scoreRhythm(beats, [1010, 1480, 2060, 2530], 0, "B").score).toBe(2);
  });

  it("removes device latency before matching", () => {
    expect(scoreRhythm(beats, [1180, 1680, 2180, 2680], 180, "C").score).toBe(2);
    expect(scoreRhythm(beats, [1180, 1680, 2180, 2680], 0, "C").score).toBe(0);
  });

  it("uses a wider tolerance on level A than level C", () => {
    const taps = [1170, 1670, 2170, 2670];
    expect(scoreRhythm(beats, taps, 0, "A").score).toBe(2);
    expect(scoreRhythm(beats, taps, 0, "C").score).toBe(0);
  });

  it("gives partial credit and never reuses a tap", () => {
    expect(scoreRhythm(beats, [1000, 1500], 0, "B").score).toBe(1);
    expect(scoreRhythm([1000, 1050], [1020], 0, "B").hits).toBe(1);
    expect(scoreRhythm(beats, [], 0, "B").score).toBe(0);
  });
});

describe("scoreIntonation", () => {
  const plan = buildSyllablePlan({ phrase, level: "B", bpm: 80, mode: "karaoke" });
  const windows = syllableWindows(plan);
  const targets = plan.syllables.map((s) => s.pitch);

  const contourFor = (hzPerSyllable: (number | null)[]): PitchFrame[] =>
    windows.flatMap((w, i) =>
      [0.2, 0.4, 0.6, 0.8].map((f) => ({
        tMs: w.startMs + (w.endMs - w.startMs) * f,
        hz: hzPerSyllable[i] ?? null,
      })),
    );

  it("scores 2 when pitch direction follows the target, whatever the absolute pitch", () => {
    expect(
      scoreIntonation({
        contour: contourFor([300, 220, 300, 220]),
        windows,
        targetPitches: targets,
      }),
    ).toBe(2);
    expect(
      scoreIntonation({
        contour: contourFor([150, 110, 150, 110]),
        windows,
        targetPitches: targets,
      }),
    ).toBe(2);
  });

  it("scores 0 for a flat or opposite contour", () => {
    expect(
      scoreIntonation({
        contour: contourFor([200, 200, 200, 200]),
        windows,
        targetPitches: targets,
      }),
    ).toBe(0);
    expect(
      scoreIntonation({
        contour: contourFor([220, 300, 220, 300]),
        windows,
        targetPitches: targets,
      }),
    ).toBe(0);
  });

  it("returns null when fewer than half of the frames are voiced", () => {
    expect(
      scoreIntonation({
        contour: contourFor([300, null, null, null]),
        windows,
        targetPitches: targets,
      }),
    ).toBeNull();
    expect(scoreIntonation({ contour: [], windows, targetPitches: targets })).toBeNull();
  });
});

describe("sessionPercent", () => {
  it("divides earned by max points and skips null scores", () => {
    expect(sessionPercent([{ rhythm: 2, intonation: null, clarity: 1 }])).toBe(75);
    expect(sessionPercent([{ rhythm: 2, intonation: 2, clarity: 2 }])).toBe(100);
  });

  it("prefers the therapist clarity over the caregiver's", () => {
    expect(
      sessionPercent([{ rhythm: 2, intonation: null, clarity: 2, therapistClarity: 0 }]),
    ).toBe(50);
  });

  it("returns null with nothing to score", () => {
    expect(sessionPercent([])).toBeNull();
  });
});

describe("mit plan", () => {
  it("lifts stressed syllables in karaoke and keeps one pitch in rhythm mode", () => {
    const k = buildSyllablePlan({ phrase, level: "B", bpm: 80, mode: "karaoke" });
    expect(k.syllables.map((s) => s.pitch)).toEqual(["high", "low", "high", "low"]);
    const r = buildSyllablePlan({ phrase, level: "B", bpm: 80, mode: "rhythm" });
    expect(new Set(r.syllables.map((s) => s.pitch))).toEqual(new Set(["low"]));
  });

  it("clamps tempo to the level maximum and puts one syllable on each beat", () => {
    const plan = buildSyllablePlan({ phrase, level: "A", bpm: 140, mode: "karaoke" });
    expect(plan.bpm).toBe(70);
    const beats = beatTimesMs(plan);
    expect(beats[1]! - beats[0]!).toBeCloseTo(plan.beatMs);
  });

  it("stresses the penultimate syllable of each word", () => {
    expect(stressedIndicesOfWords([["te", "ri", "ma"], ["ka", "sih"], ["ke"]])).toEqual([
      1, 3, 5,
    ]);
  });
});
