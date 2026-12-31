import type { MetronomeContext } from "./metronome";
import { beatIntervalSeconds, computeBeatTimes, Metronome } from "./metronome";

function createHarness() {
  const state = { currentTime: 0 };
  const gains: { ramps: number[]; disconnect: () => void }[] = [];
  const oscStarts: number[] = [];
  let tick: (() => void) | null = null;
  const clearInterval = vi.fn();

  const context = {
    get currentTime() {
      return state.currentTime;
    },
    destination: {},
    createGain: () => {
      const ramps: number[] = [];
      const gain = {
        ramps,
        gain: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: (value: number) => {
            ramps.push(value);
          },
        },
        connect: vi.fn(),
        disconnect: vi.fn(),
      };
      gains.push(gain);
      return gain;
    },
    createOscillator: () => ({
      type: "sine",
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: (at: number) => {
        oscStarts.push(at);
      },
      stop: vi.fn(),
      onended: null,
    }),
  } as unknown as MetronomeContext;

  const metronome = new Metronome({
    context,
    setIntervalFn: (handler) => {
      tick = handler;
      return 1;
    },
    clearIntervalFn: clearInterval,
  });

  return {
    metronome,
    gains,
    oscStarts,
    clearInterval,
    advanceTo(time: number) {
      state.currentTime = time;
      tick?.();
    },
  };
}

describe("beat timing helpers", () => {
  it("converts bpm to seconds", () => {
    expect(beatIntervalSeconds(60)).toBe(1);
    expect(beatIntervalSeconds(120)).toBe(0.5);
  });

  it("computes evenly spaced beat times", () => {
    expect(computeBeatTimes(1, 120, 4)).toEqual([1, 1.5, 2, 2.5]);
  });
});

describe("Metronome", () => {
  it("schedules only beats inside the lookahead window", () => {
    const { metronome, oscStarts, advanceTo } = createHarness();
    const beats: [number, number][] = [];
    metronome.start({
      bpm: 60,
      startAt: 1,
      onBeat: (i, t) => beats.push([i, t]),
    });
    expect(beats).toEqual([]);

    advanceTo(0.95);
    expect(beats).toEqual([[0, 1]]);

    advanceTo(1.5);
    expect(beats).toHaveLength(1);

    advanceTo(2);
    expect(beats).toEqual([
      [0, 1],
      [1, 2],
    ]);
    expect(oscStarts).toEqual([1, 2]);
    expect(metronome.getBeatTime(3)).toBe(4);
    expect(metronome.bpm).toBe(60);
  });

  it("skips beats that are already past after the scheduler was throttled", () => {
    const { metronome, oscStarts, advanceTo } = createHarness();
    const beats: number[] = [];
    metronome.start({ bpm: 60, startAt: 1, onBeat: (i) => beats.push(i) });

    advanceTo(5.95);

    expect(beats).toEqual([0, 1, 2, 3, 4, 5]);
    expect(oscStarts).toEqual([6]);
  });

  it("stops the scheduler and silences pending clicks", () => {
    const { metronome, gains, clearInterval } = createHarness();
    metronome.start({ bpm: 90, startAt: 0.05 });
    metronome.stop();
    expect(clearInterval).toHaveBeenCalledOnce();
    expect(gains[0]?.disconnect).toBeDefined();
    expect(metronome.isRunning).toBe(false);
  });

  it("fades clicks to silence while beat callbacks continue", () => {
    const { metronome, gains, oscStarts, advanceTo } = createHarness();
    const indexes: number[] = [];
    metronome.start({
      bpm: 60,
      startAt: 0.05,
      volume: 1,
      onBeat: (i) => indexes.push(i),
    });
    metronome.fadeOut(4);
    for (let beat = 1; beat <= 6; beat++) advanceTo(beat);

    expect(indexes).toEqual([0, 1, 2, 3, 4, 5, 6]);
    // Beats 0-4 are audible, 5 and 6 are silent.
    expect(oscStarts).toHaveLength(5);
    const peaks = gains.slice(1).map((g) => g.ramps[0] ?? 0);
    expect(peaks[0]).toBeCloseTo(0.6, 6);
    expect(peaks[1]).toBeCloseTo(0.6, 6);
    for (let i = 2; i < peaks.length; i++) {
      expect(peaks[i]).toBeLessThan(peaks[i - 1] ?? 0);
    }
  });

  it("applies setVolume to upcoming beats", () => {
    const { metronome, gains, advanceTo } = createHarness();
    metronome.start({ bpm: 60, startAt: 0.05, volume: 1 });
    metronome.setVolume(0.5);
    advanceTo(1);
    expect(gains[1]?.ramps[0]).toBeCloseTo(0.6, 6);
    expect(gains[2]?.ramps[0]).toBeCloseTo(0.3, 6);
  });
});
