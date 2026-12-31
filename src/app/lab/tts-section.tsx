"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { WebSpeechTTS } from "@/core/tts";

import { errorMessage, LabError, LabRange, LabReadout, LabSection } from "./lab-section";
import { t } from "./lab-strings";

const noopSubscribe = () => () => undefined;
const detectSupport = () => new WebSpeechTTS().isSupported();

export function TtsSection() {
  const ttsRef = useRef<WebSpeechTTS | null>(null);
  const [rate, setRate] = useState(0.8);
  const [voice, setVoice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const supported = useSyncExternalStore(noopSubscribe, detectSupport, () => true);

  useEffect(
    () => () => {
      ttsRef.current?.cancel();
    },
    [],
  );

  const speak = async () => {
    setError(null);
    const tts = (ttsRef.current ??= new WebSpeechTTS());
    try {
      await tts.speak(t.tts.phrase, { rate });
      setVoice(
        tts.lastVoice
          ? `${tts.lastVoice.name} (${tts.lastVoice.lang})`
          : t.tts.defaultVoice,
      );
    } catch (e) {
      setError(`${t.tts.error}: ${errorMessage(e)}`);
    }
  };

  return (
    <LabSection title={t.tts.title}>
      <LabRange
        label={t.tts.rate}
        value={rate}
        min={0.5}
        max={1}
        step={0.05}
        onChange={setRate}
      />
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        disabled={!supported}
        onClick={speak}
      >
        {t.tts.speak}
      </Button>
      {supported ? null : <LabError message={t.tts.unsupported} />}
      <LabReadout label={t.tts.voice} value={voice ?? "—"} />
      <LabError message={error} />
    </LabSection>
  );
}
