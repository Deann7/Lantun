"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { SCREENING_ANSWERS, type ScreeningAnswer } from "../lib/profile-form";

function Question({
  text,
  value,
  onChange,
}: {
  text: string;
  value: ScreeningAnswer | null;
  onChange: (value: ScreeningAnswer) => void;
}) {
  const t = useTranslations("onboarding");
  return (
    <fieldset className="space-y-3">
      <legend className="text-lg font-bold">{text}</legend>
      <div role="radiogroup" aria-label={text} className="grid grid-cols-3 gap-2">
        {SCREENING_ANSWERS.map((answer) => (
          <button
            key={answer}
            type="button"
            role="radio"
            aria-checked={value === answer}
            onClick={() => onChange(answer)}
            className={
              "tap-target rounded-2xl border-2 px-2 py-2 text-base font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring " +
              (value === answer
                ? "border-primary-pressed bg-primary text-primary-foreground"
                : "border-input bg-card hover:bg-muted")
            }
          >
            {t(answer)}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ScreeningStep({
  onNext,
  onBack,
}: {
  onNext: (answers: ScreeningAnswer[]) => void;
  onBack: () => void;
}) {
  const t = useTranslations("onboarding");
  const [q1, setQ1] = useState<ScreeningAnswer | null>(null);
  const [q2, setQ2] = useState<ScreeningAnswer | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold">{t("screeningTitle")}</h2>
        <p className="mt-1 text-muted-foreground">{t("screeningHint")}</p>
      </div>
      <Question text={t("q1")} value={q1} onChange={setQ1} />
      <Question text={t("q2")} value={q2} onChange={setQ2} />
      <div className="flex gap-3">
        <Button variant="outline" size="xl" onClick={onBack}>
          {t("back")}
        </Button>
        <Button
          variant="pressable"
          size="xl"
          className="flex-1"
          disabled={!q1 || !q2}
          onClick={() => q1 && q2 && onNext([q1, q2])}
        >
          {t("next")}
        </Button>
      </div>
    </div>
  );
}
