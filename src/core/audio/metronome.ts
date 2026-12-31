export type MetronomeContext = Pick<
  AudioContext,
  "currentTime" | "createOscillator" | "createGain" | "destination"
>;

export interface MetronomeOptions {
  context: MetronomeContext;
  now?: () => number;
  setIntervalFn?: (handler: () => void, ms: number) => unknown;
  clearIntervalFn?: (handle: unknown) => void;
}

export interface MetronomeStartParams {
  bpm: number;
  startAt?: number;
  volume?: number;
  /** Fires when a beat is scheduled (up to the lookahead before it sounds); use audioTime for precise timing. */
  onBeat?: (beatIndex: number, audioTime: number) => void;
}

const SCHEDULER_INTERVAL_MS = 25;
const LOOKAHEAD_S = 0.1;
const DEFAULT_START_DELAY_S = 0.1;
const CLICK_SILENT_BELOW = 0.002;
const STALE_BEAT_S = 0.05;

export function beatIntervalSeconds(bpm: number): number {
  return 60 / bpm;
}

export function computeBeatTimes(startAt: number, bpm: number, count: number): number[] {
  const interval = beatIntervalSeconds(bpm);
  return Array.from({ length: count }, (_, i) => startAt + i * interval);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export class Metronome {
  private readonly context: MetronomeContext;
  private readonly now: () => number;
  private readonly setIntervalFn: (handler: () => void, ms: number) => unknown;
  private readonly clearIntervalFn: (handle: unknown) => void;

  private timer: unknown = null;
  private output: GainNode | null = null;
  private onBeat: MetronomeStartParams["onBeat"];
  private startAt = 0;
  private nextBeat = 0;
  private volume = 1;
  private fadeStartBeat: number | null = null;
  private fadeBeats = 0;
  private currentBpm = 0;

  constructor({ context, now, setIntervalFn, clearIntervalFn }: MetronomeOptions) {
    this.context = context;
    this.now = now ?? (() => context.currentTime);
    this.setIntervalFn = setIntervalFn ?? ((handler, ms) => setInterval(handler, ms));
    this.clearIntervalFn =
      clearIntervalFn ??
      ((handle) => clearInterval(handle as ReturnType<typeof setInterval>));
  }

  get bpm(): number {
    return this.currentBpm;
  }

  get isRunning(): boolean {
    return this.timer !== null;
  }

  start({ bpm, startAt, volume = 1, onBeat }: MetronomeStartParams): void {
    this.stop();
    this.currentBpm = bpm;
    this.startAt = startAt ?? this.now() + DEFAULT_START_DELAY_S;
    this.volume = clamp01(volume);
    this.onBeat = onBeat;
    this.nextBeat = 0;
    this.fadeStartBeat = null;
    this.fadeBeats = 0;

    this.output = this.context.createGain();
    this.output.connect(this.context.destination);

    this.tick();
    this.timer = this.setIntervalFn(() => this.tick(), SCHEDULER_INTERVAL_MS);
  }

  stop(): void {
    if (this.timer !== null) {
      this.clearIntervalFn(this.timer);
      this.timer = null;
    }
    if (this.output) {
      this.output.disconnect();
      this.output = null;
    }
  }

  setVolume(volume: number): void {
    this.volume = clamp01(volume);
  }

  /** Lowers the click to silence over `overBeats` beats; beat callbacks keep firing. */
  fadeOut(overBeats: number): void {
    this.fadeStartBeat = this.nextBeat;
    this.fadeBeats = Math.max(1, overBeats);
  }

  getBeatTime(index: number): number {
    return this.startAt + index * beatIntervalSeconds(this.currentBpm);
  }

  private beatVolume(index: number): number {
    if (this.fadeStartBeat === null || index < this.fadeStartBeat) {
      return this.volume;
    }
    const progress = (index - this.fadeStartBeat) / this.fadeBeats;
    return this.volume * Math.max(0, 1 - progress);
  }

  private tick(): void {
    const horizon = this.now() + LOOKAHEAD_S;
    while (this.getBeatTime(this.nextBeat) < horizon) {
      const index = this.nextBeat;
      const time = this.getBeatTime(index);
      this.scheduleClick(time, this.beatVolume(index));
      this.onBeat?.(index, time);
      this.nextBeat += 1;
    }
  }

  private scheduleClick(time: number, volume: number): void {
    if (!this.output || volume < CLICK_SILENT_BELOW) return;
    const ctx = this.context;
    // After a throttled tab wakes up, skip beats that are already past instead of bursting them.
    if (time < ctx.currentTime - STALE_BEAT_S) return;
    const at = Math.max(time, ctx.currentTime);
    const peak = volume * 0.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    gain.connect(this.output);

    // Short downward blip reads as a soft woodblock.
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1100, at);
    osc.frequency.exponentialRampToValueAtTime(700, at + 0.05);
    osc.connect(gain);
    osc.start(at);
    osc.stop(at + 0.08);
    osc.onended = () => {
      gain.disconnect();
    };
  }
}
