type AudioContextFactory = () => AudioContext;

interface WindowWithWebkitAudio {
  AudioContext?: typeof AudioContext;
  webkitAudioContext?: typeof AudioContext;
}

let factory: AudioContextFactory = defaultFactory;
let context: AudioContext | null = null;
let unlocked = false;
let listenersBoundTo: AudioContext | null = null;

function defaultFactory(): AudioContext {
  const w = window as unknown as WindowWithWebkitAudio;
  const Ctor = w.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) throw new Error("Web Audio tidak didukung di peramban ini");
  return new Ctor();
}

/** Replaces the AudioContext factory and drops the shared instance (tests). */
export function setAudioContextFactory(next: AudioContextFactory | null): void {
  factory = next ?? defaultFactory;
  context = null;
  unlocked = false;
  listenersBoundTo = null;
}

function resumeIfSuspended(ctx: AudioContext): void {
  // iOS reports "interrupted", which is not in the standard state union.
  const state = ctx.state as string;
  if (state === "suspended" || state === "interrupted") {
    ctx.resume().catch(() => undefined);
  }
}

function bindRecoveryListeners(ctx: AudioContext): void {
  if (listenersBoundTo === ctx) return;
  listenersBoundTo = ctx;
  ctx.addEventListener("statechange", () => {
    if (unlocked) resumeIfSuspended(ctx);
  });
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && unlocked) {
        resumeIfSuspended(ctx);
      }
    });
  }
}

export function getAudioContext(): AudioContext {
  if (!context) {
    context = factory();
    bindRecoveryListeners(context);
  }
  return context;
}

/** Must be called synchronously from a user gesture handler (iOS Safari). */
export async function unlockAudio(): Promise<AudioContext> {
  const ctx = getAudioContext();
  if (unlocked && ctx.state === "running") return ctx;

  const resuming = ctx.resume();
  const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start(0);
  await resuming;
  unlocked = true;
  return ctx;
}

export function isAudioUnlocked(): boolean {
  return unlocked && context !== null && context.state === "running";
}
