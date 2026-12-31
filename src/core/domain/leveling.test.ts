import { describe, expect, it } from "vitest";

import { decideLevel, MIN_ATTEMPTS_FOR_LEVEL, sessionsForLeveling } from "./leveling";

const s = (level: "A" | "B" | "C", scorePct: number | null) => ({ level, scorePct });

describe("sessionsForLeveling", () => {
  it("drops sessions with too few attempts so an abandoned session cannot move the level", () => {
    const counts = new Map([
      ["long", MIN_ATTEMPTS_FOR_LEVEL],
      ["short", MIN_ATTEMPTS_FOR_LEVEL - 1],
    ]);
    const kept = sessionsForLeveling(
      [{ id: "long" }, { id: "short" }, { id: "unknown" }],
      counts,
    );
    expect(kept).toEqual([{ id: "long" }]);
  });
});

describe("decideLevel", () => {
  it("levels up after two consecutive sessions at or above 80%", () => {
    expect(decideLevel("A", [s("A", 80), s("A", 92)])).toEqual({
      level: "B",
      change: "auto_up",
    });
  });

  it("does not level up on a single strong session or a broken streak", () => {
    expect(decideLevel("A", [s("A", 95)]).change).toBeNull();
    expect(decideLevel("A", [s("A", 90), s("A", 79.9), s("A", 85)]).change).toBeNull();
  });

  it("levels down when the latest session is below 50%", () => {
    expect(decideLevel("B", [s("B", 90), s("B", 49)])).toEqual({
      level: "A",
      change: "auto_down",
    });
  });

  it("clamps at A and C", () => {
    expect(decideLevel("A", [s("A", 10)])).toEqual({ level: "A", change: null });
    expect(decideLevel("C", [s("C", 90), s("C", 90)])).toEqual({
      level: "C",
      change: null,
    });
  });

  it("starts a fresh streak after a level change", () => {
    expect(decideLevel("B", [s("A", 90), s("A", 90), s("B", 85)]).change).toBeNull();
  });

  it("ignores sessions without a score", () => {
    expect(decideLevel("A", [s("A", 85), s("A", null), s("A", 90)]).change).toBe(
      "auto_up",
    );
  });
});
