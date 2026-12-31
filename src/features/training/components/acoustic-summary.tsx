"use client";

import { useTranslations } from "next-intl";

import type { AcousticMetrics } from "@/core/domain";

const seconds = (ms: number) => Math.round(ms / 100) / 10;

/** Plain-language view of the experimental acoustic measures; it never grades pronunciation. */
export function AcousticSummary({ acoustic }: { acoustic: AcousticMetrics | null }) {
  const t = useTranslations("training");
  if (!acoustic) return null;

  return (
    <div className="space-y-1 rounded-2xl bg-muted p-3 text-base">
      <p className="flex flex-wrap items-center gap-2 font-bold">
        {t("measuredTitle")}
        <span className="rounded-full bg-card px-2 py-0.5 text-xs font-bold">
          {t("experimental")}
        </span>
      </p>
      <p>
        {t("soundsHeard", {
          heard: acoustic.onsets,
          expected: acoustic.expectedSyllables,
        })}
      </p>
      <p>{t("speakingTime", { sec: seconds(acoustic.speakingMs) })}</p>
      {acoustic.onsets > 1 ? (
        <p>{t("longestPause", { sec: seconds(acoustic.longestPauseMs) })}</p>
      ) : null}
      {acoustic.completeness < 0.67 ? (
        <p className="font-bold">{t("trySlower")}</p>
      ) : null}
      <p className="text-sm text-muted-foreground">{t("measureNote")}</p>
    </div>
  );
}
