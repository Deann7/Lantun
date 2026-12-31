import { describe, expect, it } from "vitest";

import { buildSyllablePlan, type Phrase } from "@/core/domain";

import { evaluatePatientTurn } from "./evaluate";

const phrase: Phrase = {
  id: "p",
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

describe("evaluatePatientTurn", () => {
  const plan = buildSyllablePlan({ phrase, level: "B", bpm: 80, mode: "karaoke" });
  const onBeat = plan.syllables.map((s) => s.startMs + 20);

  it("scores rhythm from taps and leaves intonation null without a contour", () => {
    expect(
      evaluatePatientTurn({
        plan,
        mode: "karaoke",
        level: "B",
        latencyMs: 0,
        tapTimesMs: onBeat,
        contour: [],
      }),
    ).toEqual({ rhythm: 2, intonation: null, acoustic: null });
  });

  it("never scores intonation in rhythm mode", () => {
    const rhythmPlan = buildSyllablePlan({ phrase, level: "B", bpm: 80, mode: "rhythm" });
    const result = evaluatePatientTurn({
      plan: rhythmPlan,
      mode: "rhythm",
      level: "B",
      latencyMs: 0,
      tapTimesMs: [],
      contour: [{ tMs: 1000, hz: 200 }],
    });
    expect(result).toEqual({ rhythm: 0, intonation: null, acoustic: null });
  });

  it("measures what the microphone heard in both modes", () => {
    const contour = Array.from({ length: 160 }, (_, i) => {
      const tMs = i * 30;
      const loud = plan.syllables.some((s) => tMs >= s.startMs && tMs < s.startMs + 300);
      return { tMs, hz: loud ? 220 : null, rms: loud ? 0.2 : 0.002 };
    });
    const result = evaluatePatientTurn({
      plan,
      mode: "rhythm",
      level: "B",
      latencyMs: 0,
      tapTimesMs: onBeat,
      contour,
    });
    expect(result.intonation).toBeNull();
    expect(result.acoustic).toMatchObject({ onsets: 4, expectedSyllables: 4 });
  });
});
