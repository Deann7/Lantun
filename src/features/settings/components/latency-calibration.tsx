"use client";

import { useTranslations } from "next-intl";
import { type PointerEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { clampLatencyMs, estimateLatencyMs, Metronome, unlockAudio } from "@/core/audio";

import { useSettingsStore } from "../store";

const CLICKS = 8;
const BPM = 80;

export function LatencyCalibration() {
  const t = useTranslations("settings");
  const latencyMs = useSettingsStore((s) => s.latencyMs);
  const setLatencyMs = useSettingsStore((s) => s.setLatencyMs);

  const metronomeRef = useRef<Metronome | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clicksRef = useRef<number[]>([]);
  const tapsRef = useRef<number[]>([]);
  const activeRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<number | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);

  useEffect(
    () => () => {
      activeRef.current = false;
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      metronomeRef.current?.stop();
    },
    [],
  );

  async function start() {
    setFailed(false);
    setResult(undefined);
    clicksRef.current = [];
    tapsRef.current = [];
    try {
      const ctx = await unlockAudio();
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
          clicksRef.current.push(
            performance.now() + (audioTime - ctx.currentTime) * 1000,
          );
          if (index === CLICKS - 1) {
            timerRef.current = setTimeout(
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
    } catch {
      activeRef.current = false;
      setRunning(false);
      setFailed(true);
    }
  }

  function tap(event: PointerEvent<HTMLButtonElement>) {
    if (activeRef.current) tapsRef.current.push(event.timeStamp);
  }

  return (
    <section className="space-y-4 rounded-3xl border border-border bg-card p-5">
      <div>
        <h2 className="text-lg font-extrabold">{t("latency")}</h2>
        <p className="mt-1 text-base text-muted-foreground">{t("latencyHint")}</p>
      </div>
      <p className="font-bold">{t("latencyCurrent", { ms: latencyMs })}</p>
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        disabled={running}
        onClick={start}
      >
        {running ? t("latencyRunning") : t("latencyStart")}
      </Button>
      {running ? (
        <button
          type="button"
          onPointerDown={tap}
          className="min-h-32 w-full pressable touch-manipulation rounded-3xl bg-secondary text-2xl font-extrabold text-secondary-foreground select-none"
        >
          {t("latencyTap")}
        </button>
      ) : null}
      <div role="status" className="space-y-3">
        {result === null ? <p>{t("latencyInsufficient")}</p> : null}
        {typeof result === "number" ? (
          <>
            <p className="font-bold">{t("latencyResult", { ms: result })}</p>
            <Button
              variant="outline"
              size="xl"
              className="w-full"
              onClick={() => setLatencyMs(clampLatencyMs(result))}
            >
              {t("latencyApply")}
            </Button>
          </>
        ) : null}
        {failed ? (
          <p className="font-bold text-destructive">{t("latencyError")}</p>
        ) : null}
      </div>
      {latencyMs !== 0 ? (
        <Button
          variant="ghost"
          size="xl"
          className="w-full text-base"
          onClick={() => setLatencyMs(0)}
        >
          {t("latencyReset")}
        </Button>
      ) : null}
    </section>
  );
}
