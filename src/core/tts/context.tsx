"use client";

import { createContext, type ReactNode, useContext, useState } from "react";

import { ClipTTS } from "./clip-tts";
import type { TTSEngine } from "./types";
import { WebSpeechTTS } from "./web-speech-tts";

const TtsContext = createContext<TTSEngine | null>(null);

export interface VoiceClips {
  baseUrl: string;
  clips: Readonly<Record<string, string>>;
}

export function TtsProvider({
  engine,
  voice,
  children,
}: {
  engine?: TTSEngine;
  /** Recorded clips played for known texts; everything else uses the browser voice. */
  voice?: VoiceClips;
  children: ReactNode;
}) {
  const [value] = useState<TTSEngine>(() => {
    if (engine) return engine;
    const browser = new WebSpeechTTS();
    return voice ? new ClipTTS({ ...voice, fallback: browser }) : browser;
  });
  return <TtsContext.Provider value={value}>{children}</TtsContext.Provider>;
}

export function useTts(): TTSEngine {
  const engine = useContext(TtsContext);
  if (!engine) throw new Error("useTts must be used inside <TtsProvider>");
  return engine;
}
