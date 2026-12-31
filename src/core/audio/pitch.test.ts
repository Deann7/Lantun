import { detectPitchFrame } from "./pitch";

const SAMPLE_RATE = 44100;

function sine(hz: number, amplitude = 0.5, length = 2048): Float32Array {
  const buffer = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buffer[i] = amplitude * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE);
  }
  return buffer;
}

describe("detectPitchFrame", () => {
  it.each([110, 220, 440])("detects a %i Hz sine", (hz) => {
    const detected = detectPitchFrame(sine(hz), SAMPLE_RATE);
    expect(detected).not.toBeNull();
    expect(Math.abs((detected ?? 0) - hz)).toBeLessThan(hz * 0.015 + 1);
  });

  it("returns null for silence", () => {
    expect(detectPitchFrame(new Float32Array(2048), SAMPLE_RATE)).toBeNull();
  });

  it("returns null for very quiet signals", () => {
    expect(detectPitchFrame(sine(220, 0.001), SAMPLE_RATE)).toBeNull();
  });

  it("returns null outside the allowed range", () => {
    expect(detectPitchFrame(sine(220), SAMPLE_RATE, { minHz: 300 })).toBeNull();
  });
});
