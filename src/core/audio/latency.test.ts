import { clampLatencyMs, estimateLatencyMs } from "./latency";

describe("estimateLatencyMs", () => {
  const clicks = [1000, 1500, 2000, 2500, 3000];

  it("returns the median signed offset of tap - click", () => {
    const taps = [1080, 1590, 2085, 2570, 3100];
    expect(estimateLatencyMs(clicks, taps)).toBe(85);
  });

  it("is negative when taps come early", () => {
    expect(estimateLatencyMs(clicks, [960, 1470, 1960])).toBe(-40);
  });

  it("returns null with fewer than 3 usable pairs", () => {
    expect(estimateLatencyMs(clicks, [1100, 1600])).toBeNull();
  });

  it("ignores pairs further than 600ms from any click", () => {
    expect(estimateLatencyMs([0, 2000, 4000], [100, 2100, 4100, 1000])).toBe(100);
    expect(estimateLatencyMs([0, 2000, 4000], [100, 2100, 1000])).toBeNull();
  });

  it("returns null without clicks", () => {
    expect(estimateLatencyMs([], [1, 2, 3])).toBeNull();
  });
});

describe("clampLatencyMs", () => {
  it("clamps to [-300, 600]", () => {
    expect(clampLatencyMs(-1000)).toBe(-300);
    expect(clampLatencyMs(900)).toBe(600);
    expect(clampLatencyMs(120)).toBe(120);
  });
});
