"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Kiki, type KikiPose } from "@/components/brand";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getPhrase, getQuest, getSong } from "@/content";
import { LEVEL_CONFIG, type Phrase, scaledBpm } from "@/core/domain";
import { useProfile } from "@/features/onboarding";
import { useSettingsStore } from "@/features/settings";
import { cn } from "@/lib/utils";

import { type TrainingConfig, useTrainingSession } from "../hooks/use-training-session";
import { ArticulationPanel } from "./articulation-panel";
import { CaregiverScoreCard } from "./caregiver-score-card";
import { PhraseDisplay } from "./phrase-display";
import { PreSessionCheck } from "./pre-session-check";
import { SessionSummary } from "./session-summary";
import { StepIndicator } from "./step-indicator";
import { TapButton } from "./tap-button";

function Notice({
  message,
  href,
  action,
}: {
  message: string;
  href: string;
  action: string;
}) {
  return (
    <section className="space-y-5 pt-8 text-center">
      <Kiki pose="idle" className="mx-auto size-28" />
      <p className="text-xl font-bold">{message}</p>
      <Link
        href={href}
        className={cn(buttonVariants({ variant: "pressable", size: "xl" }))}
      >
        {action}
      </Link>
    </section>
  );
}

export function TrainingScreen({
  songId,
  phraseId,
  questId,
}: {
  songId?: string;
  phraseId?: string;
  questId?: string;
}) {
  const t = useTranslations("training");
  const { profile, loading } = useProfile();
  const speed = useSettingsStore((s) => s.practiceSpeed);

  if (loading) return <Skeleton className="h-96 w-full rounded-3xl" />;
  if (!profile) {
    return (
      <Notice message={t("needProfile")} href="/onboarding" action={t("toOnboarding")} />
    );
  }

  const song = songId ? getSong(songId) : undefined;
  const single = phraseId ? getPhrase(phraseId) : undefined;
  const phrases = song
    ? song.phraseIds.map(getPhrase).filter((p): p is Phrase => !!p)
    : single
      ? [single]
      : [];
  if (phrases.length === 0) {
    return <Notice message={t("notFound")} href="/home" action={t("finish")} />;
  }

  const rhythm = !song;
  // A quest only counts for the exercise it was written for.
  const found = questId ? getQuest(questId) : undefined;
  const quest =
    found && (song ? found.songId === song.id : found.phraseId === single?.id)
      ? { id: found.id, minAttempts: found.minAttempts, day: found.day }
      : null;
  const config: TrainingConfig = {
    phrases,
    mode: rhythm ? "rhythm" : "karaoke",
    level: profile.level,
    bpm: scaledBpm(
      profile.level,
      song ? song.bpm : LEVEL_CONFIG[profile.level].defaultBpm,
      speed,
    ),
    songId: song?.id ?? null,
    phraseId: single?.id ?? null,
    quest,
  };

  const baseHref = song ? `/train/${song.id}` : `/rhythm/${single?.id}`;

  return (
    <TrainingSession
      key={`${profile.level}-${song?.id ?? single?.id}-${quest?.id ?? ""}-${speed}`}
      config={config}
      retryHref={quest ? `${baseHref}?quest=${encodeURIComponent(quest.id)}` : baseHref}
    />
  );
}

function kikiPose(
  status: string,
  role: string,
  step: number,
  first: boolean,
  tired: boolean,
): KikiPose {
  if (tired) return "rest";
  if (status === "playing") return role === "kiki" ? "sing" : "listen";
  if (status === "scoring" || status === "finished") return "cheer";
  return step === 1 && first ? "wave" : "idle";
}

function PhraseProgress({ current, total }: { current: number; total: number }) {
  const t = useTranslations("training");
  if (total < 2) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-center text-sm font-bold text-muted-foreground">
        {t("phraseOf", { current: current + 1, total })}
      </p>
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              i <= current ? "bg-primary-pressed" : "bg-border",
            )}
          />
        ))}
      </div>
    </div>
  );
}

function TrainingSession({
  config,
  retryHref,
}: {
  config: TrainingConfig;
  retryHref: string;
}) {
  const t = useTranslations("training");
  const hand = useSettingsStore((s) => s.tapHand);
  const s = useTrainingSession(config);
  const { flow, phrase, role, actions } = s;
  const rhythm = config.mode === "rhythm";

  if (s.mood === null) return <PreSessionCheck onStart={actions.begin} />;
  if (flow.status === "finished" || s.result) {
    return (
      <SessionSummary
        result={s.result}
        retryHref={retryHref}
        tired={s.mood === "tired"}
      />
    );
  }
  if (!phrase) return null;

  const playing = flow.status === "playing";
  const ready = flow.status === "ready";
  const announce = role === "kiki" ? t("turnAnnounceKiki") : t("turnAnnounceYou");
  const kikiTurn = role === "kiki";

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col gap-5">
      <PhraseProgress current={flow.phraseIndex} total={config.phrases.length} />
      <StepIndicator step={flow.step} rhythm={rhythm} />

      <section
        key={`${flow.phraseIndex}-${flow.step}-${role}`}
        className="animate-pop space-y-4 rounded-[2rem] border-2 border-border bg-card px-4 pt-3 pb-6 text-center"
      >
        <Kiki
          pose={kikiPose(
            flow.status,
            role,
            flow.step,
            flow.phraseIndex === 0,
            s.mood === "tired",
          )}
          className="mx-auto size-32"
        />
        <p
          role="status"
          aria-live="polite"
          className={cn(
            "mx-auto inline-block rounded-full px-5 py-2 text-lg font-extrabold",
            kikiTurn
              ? "bg-secondary text-secondary-foreground"
              : "bg-accent text-accent-foreground",
          )}
        >
          <span className="sr-only">{announce}</span>
          <span aria-hidden="true">{kikiTurn ? t("turnKiki") : t("turnYou")}</span>
        </p>
        <div className="py-3">
          <PhraseDisplay
            phrase={phrase}
            activeIndex={s.activeSyllable}
            showStress={!rhythm}
          />
        </div>
        <ArticulationPanel phraseId={phrase.id} />
        {playing && kikiTurn ? (
          <p className="text-lg font-bold text-muted-foreground">{t("kikiSinging")}</p>
        ) : null}
        {playing && !kikiTurn ? <p className="text-lg font-bold">{t("youGo")}</p> : null}

        {flow.step === 5 && ready ? (
          <div className="space-y-3 rounded-3xl bg-muted p-4">
            <p className="text-xl font-bold">{t(`question.${phrase.category}`)}</p>
            <Button
              variant="outline"
              size="xl"
              onClick={() => actions.speakQuestion(t(`question.${phrase.category}`))}
            >
              {t("hearQuestion")}
            </Button>
            <p className="text-muted-foreground">{t("answerNow")}</p>
          </div>
        ) : null}
      </section>

      {s.needsCaregiver ? (
        <CaregiverScoreCard
          praiseIndex={flow.phraseIndex + flow.step}
          recording={s.pendingRecording}
          acoustic={s.pendingAcoustic}
          onScore={actions.submitScore}
          onRepeat={actions.repeat}
        />
      ) : null}

      {s.audioError ? (
        <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-center font-bold">
          {t("audioError")}
        </p>
      ) : null}

      {s.micMissing && flow.step >= 2 ? (
        <p className="text-center text-muted-foreground" role="status">
          {t("micOff")}
        </p>
      ) : null}

      {s.timeUp ? (
        <div
          role="status"
          className="animate-pop space-y-3 rounded-3xl bg-secondary p-4 text-center text-secondary-foreground"
        >
          <p className="text-lg font-bold">{t("timeUp")}</p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="pressable" size="xl" onClick={actions.finishNow}>
              {t("finish")}
            </Button>
            <Button variant="outline" size="xl" onClick={actions.dismissTimeUp}>
              {t("keepGoing")}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-auto space-y-3">
        {ready ? (
          <div className="sticky bottom-4 z-30 space-y-3 rounded-[2rem] bg-background/90 p-2 backdrop-blur">
            <Button
              variant="pressable"
              size="xl"
              className="h-20 w-full text-2xl"
              onClick={actions.play}
            >
              {kikiTurn ? t("listen") : t("yourTurn")}
            </Button>
          </div>
        ) : null}

        {playing && !kikiTurn ? (
          <div className="sticky bottom-4 z-30 rounded-[2rem] bg-background/90 p-2 backdrop-blur">
            <TapButton hand={hand} onTap={actions.tap} />
          </div>
        ) : null}

        {ready ? (
          <div className="flex gap-3">
            <Button
              variant="ghost"
              size="xl"
              className="flex-1 text-base"
              onClick={actions.skip}
            >
              {t("skip")}
            </Button>
            <Button
              variant="ghost"
              size="xl"
              className="flex-1 text-base"
              onClick={actions.finishNow}
            >
              {t("finish")}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
