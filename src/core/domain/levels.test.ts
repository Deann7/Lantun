import { describe, expect, it } from "vitest";

import { clampBpm, MIN_BPM, scaledBpm } from "./levels";

describe("scaledBpm", () => {
  it("slows the beat to 0.75× and 0.5× of the song tempo", () => {
    expect(scaledBpm("A", 60, 1)).toBe(60);
    expect(scaledBpm("A", 60, 0.75)).toBe(45);
    expect(scaledBpm("A", 60, 0.5)).toBe(30);
  });

  it("never goes below the slowest supported tempo or above the level maximum", () => {
    expect(scaledBpm("A", 56, 0.5)).toBe(MIN_BPM);
    expect(clampBpm("A", 500)).toBe(70);
  });
});
