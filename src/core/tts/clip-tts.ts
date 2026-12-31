import { resolveClipUrl } from "@/core/audio/clip-url";

import type { SpeakOptions, TTSEngine } from "./types";

export interface AudioLike {
  src: string;
  currentTime: number;
  onended: ((event: Event) => void) | null;
  onerror: ((event: Event) => void) | null;
  play(): Promise<void>;
  pause(): void;
}

export interface ClipTTSOptions {
  /** Exact spoken text → clip file name (or full URL). */
  clips: Readonly<Record<string, string>>;
  baseUrl: string;
  /** Speaks anything without a recorded clip. */
  fallback: TTSEngine;
  createAudio?: (src: string) => AudioLike;
}

/** Plays pre-generated voice clips for known texts and falls back to another engine otherwise. */
export class ClipTTS implements TTSEngine {
  private clips: Record<string, string>;
  private readonly baseUrl: string;
  private readonly fallback: TTSEngine;
  private readonly createAudio: (src: string) => AudioLike;
  private current: { audio: AudioLike; settle: () => void } | null = null;

  constructor(options: ClipTTSOptions) {
    this.clips = { ...options.clips };
    this.baseUrl = options.baseUrl.endsWith("/")
      ? options.baseUrl
      : `${options.baseUrl}/`;
    this.fallback = options.fallback;
    this.createAudio = options.createAudio ?? ((src) => new Audio(src));
  }

  /** Adds or replaces clips, e.g. published voice recordings loaded from the database. */
  addClips(extra: Readonly<Record<string, string>>): void {
    this.clips = { ...this.clips, ...extra };
  }

  isSupported(): boolean {
    return this.fallback.isSupported() || typeof Audio !== "undefined";
  }

  async speak(text: string, options?: SpeakOptions): Promise<void> {
    const file = this.clips[text.trim()];
    if (!file) return this.fallback.speak(text, options);

    this.cancel();
    const audio = this.createAudio(resolveClipUrl(this.baseUrl, file));
    try {
      await new Promise<void>((resolve, reject) => {
        const settle = () => resolve();
        this.current = { audio, settle };
        audio.onended = settle;
        audio.onerror = () => reject(new Error("clip_failed"));
        audio.play().catch(reject);
      });
    } catch {
      if (this.current?.audio === audio) this.current = null;
      return this.fallback.speak(text, options);
    }
    if (this.current?.audio === audio) this.current = null;
  }

  cancel(): void {
    const playing = this.current;
    this.current = null;
    if (playing) {
      playing.audio.pause();
      playing.audio.currentTime = 0;
      playing.settle();
    }
    this.fallback.cancel();
  }
}
