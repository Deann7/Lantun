"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { GuidePitch } from "@/core/audio";
import { GuideSynth, unlockAudio } from "@/core/audio";

import { errorMessage, LabError, LabSection } from "./lab-section";
import { t } from "./lab-strings";

const PATTERN: GuidePitch[] = ["low", "high", "low", "low"];
const SYLLABLE_S = 0.55;

export function GuideSection() {
  const synthRef = useRef<GuideSynth | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      synthRef.current?.dispose();
      synthRef.current = null;
    },
    [],
  );

  const play = async (pitches: GuidePitch[]) => {
    setError(null);
    try {
      const ctx = await unlockAudio();
      synthRef.current ??= new GuideSynth(ctx);
      const start = ctx.currentTime + 0.05;
      pitches.forEach((pitch, i) => {
        synthRef.current?.playSyllable({
          pitch,
          startTime: start + i * SYLLABLE_S,
          duration: SYLLABLE_S * 0.85,
          volume: 0.8,
        });
      });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <LabSection title={t.guide.title}>
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        onClick={() => play(["low"])}
      >
        {t.guide.low}
      </Button>
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        onClick={() => play(["high"])}
      >
        {t.guide.high}
      </Button>
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        onClick={() => play(PATTERN)}
      >
        {t.guide.pattern}
      </Button>
      <LabError message={error} />
    </LabSection>
  );
}
