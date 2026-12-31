export interface SpeakOptions {
  rate?: number;
  lang?: string;
  onBoundary?: (charIndex: number) => void;
}

export interface TTSEngine {
  isSupported(): boolean;
  speak(text: string, options?: SpeakOptions): Promise<void>;
  cancel(): void;
}
