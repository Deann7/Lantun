"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Kiki } from "@/components/brand";
import { Button, buttonVariants } from "@/components/ui/button";
import { type Mood, MOODS, sessionMinutes } from "@/core/domain";
import { cn } from "@/lib/utils";

export function PreSessionCheck({ onStart }: { onStart: (mood: Mood) => void }) {
  const t = useTranslations();
  const [symptoms, setSymptoms] = useState<"yes" | "no" | null>(null);
  const [mood, setMood] = useState<Mood | null>(null);

  if (symptoms === "yes") {
    return (
      <section role="alert" className="space-y-5 rounded-3xl bg-danger-soft p-6">
        <h1 className="text-2xl font-extrabold">{t("symptoms.stopTitle")}</h1>
        <p className="text-lg">{t("symptoms.stopBody")}</p>
        <a
          href="tel:119"
          className="inline-flex h-16 tap-target w-full items-center justify-center rounded-2xl bg-destructive text-xl font-bold text-destructive-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring"
        >
          {t("symptoms.call")}
        </a>
        <Link
          href="/home"
          className={cn(buttonVariants({ variant: "outline", size: "xl" }), "w-full")}
        >
          {t("symptoms.back")}
        </Link>
      </section>
    );
  }

  if (symptoms === null) {
    return (
      <section className="space-y-6">
        <h1 className="text-2xl font-extrabold">{t("symptoms.title")}</h1>
        <p className="text-lg">{t("symptoms.question")}</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" size="xl" onClick={() => setSymptoms("yes")}>
            {t("symptoms.yes")}
          </Button>
          <Button variant="pressable" size="xl" onClick={() => setSymptoms("no")}>
            {t("symptoms.no")}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <Kiki pose={mood === "tired" ? "rest" : "wave"} className="mx-auto size-24" />
      <h1 className="text-center text-2xl font-extrabold">{t("mood.question")}</h1>
      <div role="radiogroup" aria-label={t("mood.question")} className="grid gap-3">
        {MOODS.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={mood === m}
            onClick={() => setMood(m)}
            className={cn(
              "flex tap-target items-center justify-between rounded-2xl border-2 px-5 py-4 text-left text-xl font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring",
              mood === m
                ? "border-primary-pressed bg-primary text-primary-foreground"
                : "border-input bg-card hover:bg-muted",
            )}
          >
            {t(`mood.${m}`)}
            <span className="text-base font-semibold">
              {t("mood.minutes", { minutes: sessionMinutes(m) })}
            </span>
          </button>
        ))}
      </div>
      <Button
        variant="pressable"
        size="xl"
        className="w-full"
        disabled={!mood}
        onClick={() => mood && onStart(mood)}
      >
        {t("mood.start")}
      </Button>
    </section>
  );
}
