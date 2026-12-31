"use client";

import { useTranslations } from "next-intl";

import type { TrainingStep } from "@/core/domain";
import { cn } from "@/lib/utils";

const STEPS: readonly TrainingStep[] = [1, 2, 3, 4, 5];

export function StepIndicator({ step, rhythm }: { step: TrainingStep; rhythm: boolean }) {
  const t = useTranslations("training");
  const label = (s: TrainingStep) => (rhythm ? t(`rhythmSteps.${s}`) : t(`steps.${s}`));
  const upcoming = step < 5 ? ((step + 1) as TrainingStep) : null;

  return (
    <div className="space-y-2 text-center">
      <ol
        className="mx-auto flex max-w-xs items-center gap-1.5"
        aria-label={t("stepOf", { step, total: 5 })}
      >
        {STEPS.map((s) => (
          <li
            key={s}
            aria-current={s === step ? "step" : undefined}
            className={cn(
              "h-2.5 flex-1 rounded-full transition-colors duration-500",
              s === step ? "bg-primary-pressed" : s < step ? "bg-primary" : "bg-border",
            )}
          />
        ))}
      </ol>
      <p className="text-2xl font-extrabold">{label(step)}</p>
      <p className="min-h-5 text-sm font-semibold text-muted-foreground">
        {upcoming ? t("next", { step: label(upcoming) }) : null}
      </p>
    </div>
  );
}
