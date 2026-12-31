"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Metronome, unlockAudio } from "@/core/audio";

import { errorMessage, LabError, LabRange, LabReadout, LabSection } from "./lab-section";
import { t } from "./lab-strings";

export function MetronomeSection() {
  const metronomeRef = useRef<Metronome | null>(null);
  const [bpm, setBpm] = useState(70);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      metronomeRef.current?.stop();
      metronomeRef.current = null;
    },
    [],
  );

  const start = async () => {
    setError(null);
    try {
      const ctx = await unlockAudio();
      metronomeRef.current?.stop();
      const metronome = new Metronome({ context: ctx });
      metronomeRef.current = metronome;
      metronome.start({ bpm, volume: 0.9, onBeat: (index) => setBeat(index) });
      setRunning(true);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const stop = () => {
    metronomeRef.current?.stop();
    setRunning(false);
    setBeat(null);
  };

  return (
    <LabSection title={t.metronome.title}>
      <LabRange
        label={t.metronome.bpm}
        value={bpm}
        min={50}
        max={110}
        step={5}
        disabled={running}
        onChange={setBpm}
      />
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        onClick={running ? stop : start}
      >
        {running ? t.metronome.stop : t.metronome.start}
      </Button>
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        disabled={!running}
        onClick={() => metronomeRef.current?.fadeOut(4)}
      >
        {t.metronome.fade}
      </Button>
      <LabReadout label={t.metronome.beat} value={beat === null ? "—" : beat + 1} />
      <LabError message={error} />
    </LabSection>
  );
}
