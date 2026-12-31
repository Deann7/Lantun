import type { SpeakOptions, TTSEngine } from "./types";

export interface NullTTSCall {
  text: string;
  options: SpeakOptions | undefined;
}

export class NullTTS implements TTSEngine {
  readonly calls: NullTTSCall[] = [];
  cancelCount = 0;

  isSupported(): boolean {
    return true;
  }

  speak(text: string, options?: SpeakOptions): Promise<void> {
    this.calls.push({ text, options });
    return Promise.resolve();
  }

  cancel(): void {
    this.cancelCount += 1;
  }
}
