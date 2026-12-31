import {
  GuideSynth,
  loadClipBuffers,
  MediaRecorderRecorder,
  Metronome,
  PitchTracker,
  type Recorder,
  type RecordingResult,
  resolveClipUrl,
  unlockAudio,
} from "@/core/audio";
import type { PitchFrame, SyllablePlan } from "@/core/domain";

import type { GuideSettings, TurnRole } from "./flow";

/** Sung syllable clips; syllables without one fall back to the synthetic tone. */
export interface SingingVoice {
  baseUrl: string;
  syllables: Readonly<Record<string, { low: string; high: string }>>;
}

export interface TurnRequest {
  plan: SyllablePlan;
  mode: "karaoke" | "rhythm";
  role: TurnRole;
  guide: GuideSettings;
  record: boolean;
  onSyllable?: (index: number) => void;
  voice?: SingingVoice;
}

export interface TurnOutcome {
  /** Tap times in ms relative to the start of the plan (beat 0 of the lead-in). */
  tapTimesMs: number[];
  recording: RecordingResult | null;
  contour: PitchFrame[];
}

export interface TurnHandle {
  tap(): void;
  cancel(): void;
  /** Resolves with null when the turn was cancelled. */
  done: Promise<TurnOutcome | null>;
}

export interface TurnPorts {
  unlock(): Promise<AudioContext>;
  createRecorder(): Recorder | null;
  nowMs(): number;
}

export const defaultTurnPorts: TurnPorts = {
  unlock: unlockAudio,
  createRecorder: () =>
    typeof navigator !== "undefined" && navigator.mediaDevices
      ? new MediaRecorderRecorder()
      : null,
  nowMs: () => performance.now(),
};

const START_DELAY_S = 0.2;
const TAIL_MS = 700;
const STOP_TIMEOUT_MS = 3000;

/** A recorder that never reports back must not freeze the turn. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

/** Plays the guide (and records the patient on their turn). Must be called from a user gesture. */
export async function startTurn(
  request: TurnRequest,
  ports: TurnPorts = defaultTurnPorts,
): Promise<TurnHandle> {
  const { plan, mode, role, guide, onSyllable, voice } = request;
  const ctx = await ports.unlock();

  const clipUrls = plan.syllables.map((s) => {
    const clip = voice?.syllables[s.text.toLowerCase()];
    return clip && voice
      ? resolveClipUrl(voice.baseUrl, s.pitch === "high" ? clip.high : clip.low)
      : null;
  });
  const wanted = clipUrls.filter((url): url is string => url !== null);
  const loaded =
    guide.volume > 0 && wanted.length > 0 ? await loadClipBuffers(ctx, wanted) : [];
  const bufferByUrl = new Map(wanted.map((url, i) => [url, loaded[i] ?? null]));

  let recorder: Recorder | null = null;
  let tracker: PitchTracker | null = null;
  if (request.record && role === "patient") {
    const candidate = ports.createRecorder();
    try {
      await candidate?.start();
      recorder = candidate;
    } catch {
      recorder = null;
    }
    const stream = recorder instanceof MediaRecorderRecorder ? recorder.stream : null;
    if (stream) {
      tracker = new PitchTracker(ctx);
      tracker.attach(stream);
    }
  }

  const startAt = ctx.currentTime + START_DELAY_S;
  const zeroMs = ports.nowMs() + START_DELAY_S * 1000;
  const timers: ReturnType<typeof setTimeout>[] = [];
  const taps: number[] = [];

  const synth = new GuideSynth(ctx);
  const metronome = mode === "rhythm" ? new Metronome({ context: ctx }) : null;
  const totalS = plan.totalMs / 1000;

  if (guide.volume > 0) {
    synth.setMasterVolume(guide.volume);
    for (const s of plan.syllables) {
      const url = clipUrls[s.index];
      const buffer = url ? bufferByUrl.get(url) : null;
      if (buffer) {
        synth.playBuffer({ buffer, startTime: startAt + s.startMs / 1000, volume: 1 });
      } else {
        synth.playSyllable({
          pitch: s.pitch,
          startTime: startAt + s.startMs / 1000,
          duration: s.durationMs / 1000,
          volume: 1,
        });
      }
    }
    if (guide.fadeOut) synth.fadeTo(0, totalS);
  }

  if (metronome && guide.volume > 0) {
    metronome.start({ bpm: plan.bpm, startAt, volume: guide.volume });
    if (guide.fadeOut) metronome.fadeOut(plan.syllables.length + plan.leadInBeats);
  }

  if (onSyllable) {
    for (const s of plan.syllables) {
      timers.push(
        setTimeout(() => onSyllable(s.index), START_DELAY_S * 1000 + s.startMs),
      );
    }
  }
  if (tracker) {
    const t = tracker;
    timers.push(setTimeout(() => t.start(), START_DELAY_S * 1000));
  }

  let settled = false;
  let resolveDone!: (value: TurnOutcome | null) => void;
  const done = new Promise<TurnOutcome | null>((resolve) => {
    resolveDone = resolve;
  });

  const cleanup = () => {
    timers.forEach(clearTimeout);
    metronome?.stop();
    synth.dispose();
  };

  timers.push(
    setTimeout(
      async () => {
        if (settled) return;
        settled = true;
        cleanup();
        let recording: RecordingResult | null = null;
        try {
          recording = recorder
            ? await withTimeout(recorder.stop(), STOP_TIMEOUT_MS)
            : null;
        } catch {
          recording = null;
          recorder?.cancel();
        }
        const contour = tracker ? tracker.stop() : [];
        tracker?.detach();
        resolveDone({ tapTimesMs: taps, recording, contour });
      },
      START_DELAY_S * 1000 + plan.totalMs + TAIL_MS,
    ),
  );

  return {
    tap() {
      if (!settled) taps.push(ports.nowMs() - zeroMs);
    },
    cancel() {
      if (settled) return;
      settled = true;
      cleanup();
      recorder?.cancel();
      tracker?.detach();
      resolveDone(null);
    },
    done,
  };
}
