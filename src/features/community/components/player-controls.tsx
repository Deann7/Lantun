"use client";

import { Pause, Play, Repeat } from "lucide-react";
import { useTranslations } from "next-intl";

import { ChoiceChip } from "@/components/common/choice-chip";
import { Button } from "@/components/ui/button";

import type { PlayerRate, SentencePlayer } from "../hooks/use-sentence-player";

function statusText(
  t: ReturnType<typeof useTranslations<"community.player">>,
  player: SentencePlayer,
): string {
  const values = { current: player.current + 1, total: player.sentences.length };
  switch (player.status) {
    case "playing":
      return t("playing", values);
    case "paused":
      return t("paused", values);
    case "done":
      return t("done");
    default:
      return t("idle");
  }
}

const RATES: { value: PlayerRate; key: "speed075" | "speed1" }[] = [
  { value: 0.75, key: "speed075" },
  { value: 1, key: "speed1" },
];

export function PlayerControls({ player }: { player: SentencePlayer }) {
  const t = useTranslations("community.player");
  const playing = player.status === "playing";

  return (
    <div
      role="group"
      aria-label={t("label")}
      className="space-y-4 rounded-3xl border border-border bg-card p-4 sm:p-5"
    >
      {player.supported ? null : (
        <p className="text-lg font-bold text-destructive">{t("ttsOff")}</p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="pressable"
          size="xl"
          onClick={player.toggle}
          disabled={!player.supported}
          aria-label={
            playing ? t("pause") : player.status === "paused" ? t("resume") : t("play")
          }
        >
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          {playing ? t("pause") : player.status === "paused" ? t("resume") : t("play")}
        </Button>
        <div role="group" aria-label={t("speed")} className="flex items-center gap-2">
          {RATES.map((rate) => (
            <ChoiceChip
              key={rate.value}
              selected={player.rate === rate.value}
              onToggle={() => player.setRate(rate.value)}
            >
              {t(rate.key)}
            </ChoiceChip>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={player.repeat}
          onClick={() => player.setRepeat(!player.repeat)}
          className={
            "inline-flex tap-target items-center gap-2 rounded-full border-2 px-4 py-2 text-base font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring " +
            (player.repeat
              ? "border-primary-pressed bg-primary text-primary-foreground"
              : "border-input bg-card text-foreground hover:bg-muted")
          }
        >
          <Repeat aria-hidden className="size-5" />
          {t("repeat")}
        </button>
      </div>
      <p role="status" aria-live="polite" className="text-base text-muted-foreground">
        {statusText(t, player)}
      </p>
    </div>
  );
}
