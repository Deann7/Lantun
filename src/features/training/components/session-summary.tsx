"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Kiki } from "@/components/brand";
import { DoseRing } from "@/components/common/dose-ring";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { SessionResult } from "../hooks/use-training-session";

export function SessionSummary({
  result,
  retryHref,
  tired,
}: {
  result: SessionResult | null;
  retryHref: string;
  tired: boolean;
}) {
  const t = useTranslations("summary");
  const tl = useTranslations("level");

  const levelLine =
    result === null
      ? null
      : result.levelAfter === result.levelBefore
        ? t("levelSame", { level: tl(result.levelAfter) })
        : result.levelAfter > result.levelBefore
          ? t("levelUp", { level: tl(result.levelAfter) })
          : t("levelDown", { level: tl(result.levelAfter) });

  const pct = result?.pct ?? null;

  return (
    <section className="space-y-6 pt-4 text-center" aria-live="polite">
      <div className="animate-pop rounded-[2rem] bg-secondary px-5 pt-4 pb-6 text-secondary-foreground">
        <Kiki pose={tired ? "rest" : "cheer"} className="mx-auto size-40" />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-balance">
          {t("title")}
        </h1>
        {tired ? <p className="mt-1 text-lg font-bold">{t("rest")}</p> : null}
      </div>

      {result ? (
        <div
          className="animate-rise space-y-4"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <div className="flex items-center gap-4 rounded-3xl border-2 border-border bg-card p-4 text-left">
            {pct !== null ? (
              <div className="relative">
                <DoseRing
                  value={pct / 100}
                  label={t("points", { pct: Math.round(pct) })}
                  className="size-20"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center text-lg font-extrabold"
                >
                  {Math.round(pct)}%
                </span>
              </div>
            ) : null}
            <div className="space-y-1 text-lg">
              <p className="font-extrabold">
                {t("effort", { count: result.phraseCount })}
              </p>
              <p>
                {pct === null ? t("noPoints") : t("points", { pct: Math.round(pct) })}
              </p>
            </div>
          </div>
          {levelLine ? (
            <p className="rounded-2xl bg-accent px-4 py-3 text-lg font-bold text-accent-foreground">
              {levelLine}
            </p>
          ) : null}
          {result.questCompleted ? (
            <p
              role="status"
              className="rounded-2xl bg-secondary px-4 py-3 text-lg font-bold text-secondary-foreground"
            >
              {t("questDone")}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-3 pt-2">
        <Link
          href="/home"
          className={cn(buttonVariants({ variant: "pressable", size: "xl" }), "w-full")}
        >
          {t("home")}
        </Link>
        <Link
          href={retryHref}
          className={cn(buttonVariants({ variant: "outline", size: "xl" }), "w-full")}
        >
          {t("again")}
        </Link>
      </div>
    </section>
  );
}
