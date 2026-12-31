import type { SpeakOptions, TTSEngine } from "./types";

export type SpeechSynthLike = Pick<
  SpeechSynthesis,
  "speak" | "cancel" | "resume" | "getVoices" | "addEventListener" | "removeEventListener"
>;

export interface WebSpeechTTSOptions {
  synth?: SpeechSynthLike | null;
  createUtterance?: (text: string) => SpeechSynthesisUtterance;
  voicesTimeoutMs?: number;
  resumeIntervalMs?: number;
}

const DEFAULT_LANG = "id-ID";
const DEFAULT_RATE = 0.8;
const DEFAULT_VOICES_TIMEOUT_MS = 1000;
// Chrome silently stops utterances longer than ~15s unless resume() is poked.
const DEFAULT_RESUME_INTERVAL_MS = 5000;
const SOFT_ERRORS = new Set(["canceled", "interrupted"]);

function normalizeLang(lang: string): string {
  return lang.replace("_", "-").toLowerCase();
}

export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  lang: string,
): SpeechSynthesisVoice | null {
  const wanted = normalizeLang(lang);
  const primary = wanted.split("-")[0] ?? wanted;
  return (
    voices.find((v) => normalizeLang(v.lang) === wanted) ??
    voices.find((v) => normalizeLang(v.lang).split("-")[0] === primary) ??
    null
  );
}

export class WebSpeechTTS implements TTSEngine {
  /** Voice chosen for the most recent speak() call, if any. */
  lastVoice: { name: string; lang: string } | null = null;

  private readonly injectedSynth: SpeechSynthLike | null | undefined;
  private readonly createUtterance: (text: string) => SpeechSynthesisUtterance;
  private readonly voicesTimeoutMs: number;
  private readonly resumeIntervalMs: number;
  private token = 0;

  constructor(options: WebSpeechTTSOptions = {}) {
    this.injectedSynth = options.synth;
    this.createUtterance =
      options.createUtterance ?? ((text) => new SpeechSynthesisUtterance(text));
    this.voicesTimeoutMs = options.voicesTimeoutMs ?? DEFAULT_VOICES_TIMEOUT_MS;
    this.resumeIntervalMs = options.resumeIntervalMs ?? DEFAULT_RESUME_INTERVAL_MS;
  }

  isSupported(): boolean {
    return this.getSynth() !== null;
  }

  async speak(text: string, options: SpeakOptions = {}): Promise<void> {
    const synth = this.getSynth();
    if (!synth) throw new Error("Text-to-speech tidak didukung");

    const { rate = DEFAULT_RATE, lang = DEFAULT_LANG, onBoundary } = options;
    const token = ++this.token;

    // iOS Safari can stall if a new utterance is queued behind a pending one.
    synth.cancel();

    const voice = await this.resolveVoice(synth, lang);
    if (token !== this.token) return;

    const utterance = this.createUtterance(text);
    utterance.lang = voice?.lang ?? lang;
    utterance.rate = rate;
    if (voice) utterance.voice = voice;
    this.lastVoice = voice ? { name: voice.name, lang: voice.lang } : null;

    return new Promise<void>((resolve, reject) => {
      let keepAlive: ReturnType<typeof setInterval> | null = null;
      const finish = () => {
        if (keepAlive !== null) clearInterval(keepAlive);
        keepAlive = null;
      };

      utterance.onboundary = (event) => {
        onBoundary?.(event.charIndex);
      };
      utterance.onend = () => {
        finish();
        resolve();
      };
      utterance.onerror = (event) => {
        finish();
        if (SOFT_ERRORS.has(event.error)) resolve();
        else reject(new Error(`Text-to-speech gagal: ${event.error}`));
      };

      keepAlive = setInterval(() => synth.resume(), this.resumeIntervalMs);
      synth.speak(utterance);
    });
  }

  cancel(): void {
    this.token += 1;
    this.getSynth()?.cancel();
  }

  private getSynth(): SpeechSynthLike | null {
    if (this.injectedSynth !== undefined) return this.injectedSynth;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return null;
    }
    return window.speechSynthesis;
  }

  private async resolveVoice(
    synth: SpeechSynthLike,
    lang: string,
  ): Promise<SpeechSynthesisVoice | null> {
    let voices = synth.getVoices();
    if (voices.length === 0) {
      await this.waitForVoices(synth);
      voices = synth.getVoices();
    }
    return pickVoice(voices, lang);
  }

  private waitForVoices(synth: SpeechSynthLike): Promise<void> {
    return new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer);
        synth.removeEventListener("voiceschanged", done);
        resolve();
      };
      const timer = setTimeout(done, this.voicesTimeoutMs);
      synth.addEventListener("voiceschanged", done);
    });
  }
}
