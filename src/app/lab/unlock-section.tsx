"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { getAudioContext, unlockAudio } from "@/core/audio";

import { errorMessage, LabError, LabReadout, LabSection } from "./lab-section";
import { t } from "./lab-strings";

interface AudioInfo {
  state: string;
  sampleRate: number;
}

function readInfo(ctx: AudioContext): AudioInfo {
  return { state: ctx.state, sampleRate: ctx.sampleRate };
}

export function UnlockSection() {
  const [info, setInfo] = useState<AudioInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const created = info !== null;

  useEffect(() => {
    if (!created) return;
    const ctx = getAudioContext();
    const update = () => setInfo(readInfo(ctx));
    ctx.addEventListener("statechange", update);
    return () => ctx.removeEventListener("statechange", update);
  }, [created]);

  const unlock = async () => {
    setError(null);
    try {
      setInfo(readInfo(await unlockAudio()));
    } catch (e) {
      setError(`${t.unlock.error}: ${errorMessage(e)}`);
    }
  };

  return (
    <LabSection title={t.unlock.title}>
      <Button variant="pressable" size="xl" className="w-full" onClick={unlock}>
        {t.unlock.button}
      </Button>
      <LabReadout label={t.unlock.state} value={info?.state ?? t.unlock.notCreated} />
      <LabReadout
        label={t.unlock.sampleRate}
        value={info ? `${info.sampleRate} ${t.hz}` : "—"}
      />
      <LabError message={error} />
    </LabSection>
  );
}
