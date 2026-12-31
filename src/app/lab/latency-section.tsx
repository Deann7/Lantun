"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { clampLatencyMs, estimateLatencyMs, Metronome, unlockAudio } from "@/core/audio";

import { errorMessage, LabError, LabReadout, LabSection } from "./lab-section";
import { t } from "./lab-strings";

const CLICKS = 8;
const BPM = 80;

export function LatencySection() {
  const metronomeRef = useRef<Metronome | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clicksRef = useRef<number[]>([]);
  const tapsRef = useRef<number[]>([]);
  const activeRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [result, setResult] = useState<number | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      activeRef.current = false;
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
      metronomeRef.current?.stop();
    },
    [],
  );

  const start = async () => {
    setError(null);
    setResult(undefined);
    setTapCount(0);
    clicksRef.current = [];
    tapsRef.current = [];
    try {
      const ctx = await unlockAudio();
      metronomeRef.current?.stop();
      const metronome = new Metronome({ context: ctx });
      metronomeRef.current = metronome;
      activeRef.current = true;
      setRunning(true);

      metronome.start({
        bpm: BPM,
        startAt: ctx.currentTime + 0.5,
        volume: 1,
        onBeat: (index, audioTime) => {
          if (index >= CLICKS) return;
          // Maps the scheduled audio time onto the event timeline (performance.now).
          clicksRef.current.push(
            performance.now() + (audioTime - ctx.currentTime) * 1000,
          );
          if (index === CLICKS - 1) {
            timeoutRef.current = setTimeout(
              () => {
                metronome.stop();
                activeRef.current = false;
                setRunning(false);
                setResult(estimateLatencyMs(clicksRef.current, tapsRef.current));
              },
              (audioTime - ctx.currentTime) * 1000 + 800,
            );
          }
        },
      });
    } catch (e) {
      activeRef.current = false;
      setRunning(false);
      setError(`${t.latency.error}: ${errorMessage(e)}`);
    }
  };

  const tap = (event: PointerEvent<HTMLButtonElement>) => {
    if (!activeRef.current) return;
    tapsRef.current.push(event.timeStamp);
    setTapCount(tapsRef.current.length);
  };

  return (
    <LabSection title={t.latency.title}>
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        disabled={running}
        onClick={start}
      >
        {running ? t.latency.running : t.latency.start}
      </Button>
      <p className="text-base text-muted-foreground">{t.latency.tapHint}</p>
      <button
        type="button"
        onPointerDown={tap}
        className="min-h-40 w-full touch-manipulation rounded-2xl bg-secondary text-3xl font-extrabold text-secondary-foreground select-none active:translate-y-1"
      >
        {t.latency.tap}
      </button>
      <LabReadout label={t.latency.taps} value={`${tapCount} / ${CLICKS}`} />
      {result === undefined ? null : (
        <>
          <LabReadout
            label={t.latency.result}
            value={result === null ? t.latency.insufficient : `${result} ${t.ms}`}
          />
          {result === null ? null : (
            <LabReadout
              label={t.latency.suggested}
              value={`${clampLatencyMs(result)} ${t.ms}`}
            />
          )}
        </>
      )}
      <LabError message={error} />
    </LabSection>
  );
}
