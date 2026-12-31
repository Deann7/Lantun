"use client";

import { useSyncExternalStore } from "react";

import { GuideSection } from "./guide-section";
import { t } from "./lab-strings";
import { LatencySection } from "./latency-section";
import { MetronomeSection } from "./metronome-section";
import { RecorderSection } from "./recorder-section";
import { TtsSection } from "./tts-section";
import { UnlockSection } from "./unlock-section";

const noopSubscribe = () => () => undefined;
const readSecure = () => window.isSecureContext;

export function LabClient() {
  const secure = useSyncExternalStore(noopSubscribe, readSecure, () => true);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.title}</h1>
        <p className="text-base text-muted-foreground">{t.intro}</p>
      </header>
      {secure ? null : (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-base font-bold text-destructive"
        >
          {t.insecure}
        </p>
      )}
      <UnlockSection />
      <GuideSection />
      <MetronomeSection />
      <RecorderSection />
      <TtsSection />
      <LatencySection />
    </main>
  );
}
