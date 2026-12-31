import { HIGH_GUIDE_HZ, LOW_GUIDE_HZ, semitonesToHz } from "./synth";

describe("semitonesToHz", () => {
  it("keeps the base at 0 semitones", () => {
    expect(semitonesToHz(261.63, 0)).toBeCloseTo(261.63, 6);
  });

  it("doubles an octave up", () => {
    expect(semitonesToHz(220, 12)).toBeCloseTo(440, 6);
  });

  it("makes a minor third ratio of about 1.1892", () => {
    expect(semitonesToHz(100, 3) / 100).toBeCloseTo(1.1892, 4);
  });

  it("places the high guide pitch a minor third above C4", () => {
    expect(LOW_GUIDE_HZ).toBe(261.63);
    expect(HIGH_GUIDE_HZ / LOW_GUIDE_HZ).toBeCloseTo(1.1892, 4);
  });
});
