import { PitchDetector } from "pitchy";

import type { PitchFrame } from "./types";

export interface DetectPitchOptions {
  minClarity?: number;
  minHz?: number;
  maxHz?: number;
}

const DEFAULT_MIN_CLARITY = 0.9;
const DEFAULT_MIN_HZ = 70;
const DEFAULT_MAX_HZ = 1000;
const MIN_RMS = 0.01;
const FRAME_INTERVAL_MS = 30;
const FFT_SIZE = 2048;

const detectors = new Map<number, PitchDetector<Float32Array>>();

function getDetector(length: number): PitchDetector<Float32Array> {
  let detector = detectors.get(length);
  if (!detector) {
    detector = PitchDetector.forFloat32Array(length);
    detectors.set(length, detector);
  }
  return detector;
}

function rms(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = buffer[i] ?? 0;
    sum += v * v;
  }
  return Math.sqrt(sum / buffer.length);
}

/** Returns the fundamental in Hz, or null for silence/unvoiced/unclear frames. */
export function detectPitchFrame(
  buffer: Float32Array,
  sampleRate: number,
  opts: DetectPitchOptions = {},
): number | null {
  const {
    minClarity = DEFAULT_MIN_CLARITY,
    minHz = DEFAULT_MIN_HZ,
    maxHz = DEFAULT_MAX_HZ,
  } = opts;
  if (buffer.length === 0 || rms(buffer) < MIN_RMS) return null;

  const [hz, clarity] = getDetector(buffer.length).findPitch(buffer, sampleRate);
  if (!Number.isFinite(hz) || clarity < minClarity) return null;
  if (hz < minHz || hz > maxHz) return null;
  return hz;
}

export class PitchTracker {
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private frames: PitchFrame[] = [];
  private startedAt = 0;
  private samples: Float32Array<ArrayBuffer> | null = null;
  private listener: ((frame: PitchFrame) => void) | null = null;

  constructor(private readonly context: AudioContext) {}

  attach(stream: MediaStream): void {
    this.detach();
    const analyser = this.context.createAnalyser();
    analyser.fftSize = FFT_SIZE;
    // Not connected to destination, so the mic is never played back.
    this.source = this.context.createMediaStreamSource(stream);
    this.source.connect(analyser);
    this.analyser = analyser;
    this.samples = new Float32Array(analyser.fftSize);
  }

  /** Called for every collected frame (e.g. for a live readout). */
  onFrame(listener: ((frame: PitchFrame) => void) | null): void {
    this.listener = listener;
  }

  start(): void {
    if (!this.analyser || this.timer !== null) return;
    this.frames = [];
    this.startedAt = performance.now();
    this.timer = setInterval(() => this.collect(), FRAME_INTERVAL_MS);
  }

  stop(): PitchFrame[] {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
    const result = this.frames;
    this.frames = [];
    return result;
  }

  detach(): void {
    this.stop();
    this.source?.disconnect();
    this.analyser?.disconnect();
    this.source = null;
    this.analyser = null;
    this.samples = null;
  }

  private collect(): void {
    if (!this.analyser || !this.samples) return;
    this.analyser.getFloatTimeDomainData(this.samples);
    const frame: PitchFrame = {
      tMs: Math.round(performance.now() - this.startedAt),
      hz: detectPitchFrame(this.samples, this.context.sampleRate),
      rms: Math.round(rms(this.samples) * 10_000) / 10_000,
    };
    this.frames.push(frame);
    this.listener?.(frame);
  }
}
