"use client";

import { Mic, Pin, PinOff, Volume2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";

export function PhraseButton({
  text,
  ownVoice,
  playing,
  pinned,
  onPlay,
  onTogglePin,
}: {
  text: string;
  ownVoice: boolean;
  playing: boolean;
  pinned?: boolean;
  onPlay: () => void;
  onTogglePin?: () => void;
}) {
  const t = useTranslations("board");
  const Icon = ownVoice ? Mic : Volume2;

  return (
    <div className="flex items-stretch gap-2">
      <button
        type="button"
        onClick={onPlay}
        aria-busy={playing}
        className={cn(
          "flex tap-target min-h-20 flex-1 pressable items-center justify-between gap-3 rounded-3xl px-5 py-3 text-left outline-none",
          playing
            ? "bg-primary text-primary-foreground"
            : "border-2 border-border bg-card text-foreground",
        )}
      >
        <span className="text-2xl font-extrabold">{text}</span>
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-bold">
          <Icon className="size-5" aria-hidden="true" />
          {playing ? t("playing") : ownVoice ? t("ownVoice") : t("readAloud")}
        </span>
      </button>
      {onTogglePin ? (
        <button
          type="button"
          onClick={onTogglePin}
          aria-pressed={pinned}
          aria-label={pinned ? t("unpin", { phrase: text }) : t("pin", { phrase: text })}
          className="inline-flex tap-target w-16 items-center justify-center rounded-3xl border-2 border-input bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
        >
          {pinned ? (
            <PinOff className="size-6" aria-hidden="true" />
          ) : (
            <Pin className="size-6" aria-hidden="true" />
          )}
        </button>
      ) : null}
    </div>
  );
}
