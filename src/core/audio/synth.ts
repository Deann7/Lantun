import type { GuidePitch } from "./types";

export const LOW_GUIDE_HZ = 261.63;
export const MINOR_THIRD_SEMITONES = 3;

export function semitonesToHz(baseHz: number, semitones: number): number {
  return baseHz * Math.pow(2, semitones / 12);
}

export const HIGH_GUIDE_HZ = semitonesToHz(LOW_GUIDE_HZ, MINOR_THIRD_SEMITONES);

export function guidePitchToHz(pitch: GuidePitch): number {
  return pitch === "high" ? HIGH_GUIDE_HZ : LOW_GUIDE_HZ;
}

export interface PlaySyllableParams {
  pitch: GuidePitch;
  startTime: number;
  duration: number;
  volume: number;
}

const ATTACK_S = 0.02;
const RELEASE_S = 0.06;
const MIN_GAIN = 0.0001;
const PEAK_GAIN = 0.5;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export class GuideSynth {
  private readonly master: GainNode;

  constructor(private readonly context: AudioContext) {
    this.master = context.createGain();
    this.master.gain.value = 1;
    this.master.connect(context.destination);
  }

  playSyllable({ pitch, startTime, duration, volume }: PlaySyllableParams): void {
    const ctx = this.context;
    const hz = guidePitchToHz(pitch);
    const peak = Math.max(MIN_GAIN, clamp01(volume)) * PEAK_GAIN;
    const start = Math.max(startTime, ctx.currentTime);
    const end = start + Math.max(duration, ATTACK_S + RELEASE_S);
    const releaseAt = end - RELEASE_S;

    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(MIN_GAIN, start);
    envelope.gain.exponentialRampToValueAtTime(peak, start + ATTACK_S);
    envelope.gain.setValueAtTime(peak, releaseAt);
    envelope.gain.exponentialRampToValueAtTime(MIN_GAIN, end);
    envelope.connect(this.master);

    // Triangle adds body, sine keeps it soft.
    const body = ctx.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(hz, start);
    const bodyGain = ctx.createGain();
    bodyGain.gain.value = 0.35;
    body.connect(bodyGain);
    bodyGain.connect(envelope);

    const soft = ctx.createOscillator();
    soft.type = "sine";
    soft.frequency.setValueAtTime(hz, start);
    const softGain = ctx.createGain();
    softGain.gain.value = 0.65;
    soft.connect(softGain);
    softGain.connect(envelope);

    for (const osc of [body, soft]) {
      osc.start(start);
      osc.stop(end + 0.02);
    }
    soft.onended = () => {
      envelope.disconnect();
      bodyGain.disconnect();
      softGain.disconnect();
    };
  }

  /** Plays a recorded clip (a sung syllable) through the same master volume and fade as the tones. */
  playBuffer({
    buffer,
    startTime,
    volume,
  }: {
    buffer: AudioBuffer;
    startTime: number;
    volume: number;
  }): void {
    const ctx = this.context;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = clamp01(volume);
    source.connect(gain);
    gain.connect(this.master);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start(Math.max(startTime, ctx.currentTime));
  }

  setMasterVolume(volume: number): void {
    const now = this.context.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(clamp01(volume), now);
  }

  fadeTo(volume: number, seconds: number): void {
    const now = this.context.currentTime;
    const gain = this.master.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(clamp01(volume), now + Math.max(0, seconds));
  }

  dispose(): void {
    this.master.disconnect();
  }
}
