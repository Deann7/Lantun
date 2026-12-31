import { describe, expect, it } from "vitest";

import {
  currentTurn,
  type FlowEvent,
  guideSettings,
  initialFlow,
  reduceFlow,
  supportForStep,
} from "./flow";

const run = (events: readonly FlowEvent[], phrases = 2) =>
  events.reduce((s, e) => reduceFlow(s, e, phrases), initialFlow());

const play: FlowEvent = { type: "play" };
const ended: FlowEvent = { type: "turn-ended" };
const scored: FlowEvent = { type: "score-done" };

const kikiStep = [play, ended];
const patientStep = [play, ended, scored];
const twoTurnStep = [...kikiStep, ...patientStep];
const fullPhrase = [
  ...kikiStep,
  ...twoTurnStep,
  ...twoTurnStep,
  ...patientStep,
  ...patientStep,
];

describe("training flow", () => {
  it("step 1 only has Kiki's turn and moves on without scoring", () => {
    expect(run(kikiStep)).toMatchObject({ step: 2, turnIndex: 0, status: "ready" });
  });

  it("alternates Kiki then the patient, and scores only the patient's turn", () => {
    const afterKiki = run([...kikiStep, ...kikiStep]);
    expect(afterKiki).toMatchObject({ step: 2, turnIndex: 1, status: "ready" });
    expect(currentTurn(afterKiki)).toBe("patient");
    expect(run([...kikiStep, ...kikiStep, play, ended]).status).toBe("scoring");
  });

  it("walks through all five steps, then the next phrase, then finishes", () => {
    expect(run(fullPhrase)).toMatchObject({ phraseIndex: 1, step: 1, status: "ready" });
    expect(run([...fullPhrase, ...fullPhrase]).status).toBe("finished");
  });

  it("lets the patient repeat or skip a step at their own pace", () => {
    expect(run([...kikiStep, { type: "repeat-step" }])).toMatchObject({
      step: 2,
      turnIndex: 0,
      status: "ready",
    });
    expect(run([{ type: "skip-step" }]).step).toBe(2);
  });

  it("returns to the same turn when a turn cannot start", () => {
    expect(run([play, { type: "abort-turn" }])).toMatchObject({
      step: 1,
      status: "ready",
    });
  });

  it("ignores events that do not apply and stops cleanly", () => {
    expect(run([ended, scored]).step).toBe(1);
    expect(run([{ type: "stop" }, play])).toMatchObject({
      status: "finished",
      stoppedEarly: true,
    });
  });
});

describe("guide settings", () => {
  it("fades the guide across the steps and honours an explicit override", () => {
    expect(guideSettings(2, "patient", "A", null)).toEqual({
      volume: 0.5,
      fadeOut: false,
    });
    expect(guideSettings(3, "patient", "B", null)).toEqual({
      volume: 0.3,
      fadeOut: true,
    });
    expect(guideSettings(4, "patient", "C", null).volume).toBe(0);
    expect(guideSettings(2, "patient", "A", 0.2).volume).toBe(0.2);
    expect(guideSettings(2, "kiki", "A", null).volume).toBeGreaterThan(0.5);
  });

  it("derives support level from the step", () => {
    expect(([2, 3, 4, 5] as const).map(supportForStep)).toEqual([
      "full",
      "partial",
      "independent",
      "independent",
    ]);
  });
});
