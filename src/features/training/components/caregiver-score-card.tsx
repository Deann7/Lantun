"use client";

import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import type { AcousticMetrics, Score } from "@/core/domain";

import { AcousticSummary } from "./acoustic-summary";
import { RecordingPreview } from "./recording-preview";

const OPTIONS: readonly Score[] = [0, 1, 2];

export function CaregiverScoreCard({
  praiseIndex,
  recording,
  acoustic,
  onScore,
  onRepeat,
}: {
  praiseIndex: number;
  recording: Blob | null;
  acoustic: AcousticMetrics | null;
  onScore: (score: Score | null) => void;
  onRepeat: () => void;
}) {
  const t = useTranslations("training");
  const praise =
    (["praise1", "praise2", "praise3"] as const)[praiseIndex % 3] ?? "praise1";

  return (
    <section
      aria-labelledby="score-title"
      className="space-y-4 rounded-3xl border-2 border-border bg-card p-5"
    >
      <p className="text-lg font-bold text-secondary-foreground">{t(praise)}</p>
      <RecordingPreview recording={recording} />
      <AcousticSummary acoustic={acoustic} />
      <div>
        <h2 id="score-title" className="text-2xl font-extrabold">
          {t("scoreTitle")}
        </h2>
        <p className="mt-1 text-muted-foreground">{t("scoreHint")}</p>
      </div>
      <div className="grid gap-3">
        {OPTIONS.map((score) => (
          <Button
            key={score}
            variant={score === 2 ? "pressable" : "outline"}
            size="xl"
            className="w-full"
            onClick={() => onScore(score)}
          >
            {t(`clarity${score}`)}
          </Button>
        ))}
      </div>
      <div className="flex gap-3">
        <Button variant="ghost" size="xl" className="flex-1 text-base" onClick={onRepeat}>
          {t("repeat")}
        </Button>
        <Button
          variant="ghost"
          size="xl"
          className="flex-1 text-base"
          onClick={() => onScore(null)}
        >
          {t("skipScore")}
        </Button>
      </div>
    </section>
  );
}
