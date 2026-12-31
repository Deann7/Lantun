"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Kiki } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { LocalLevelChange } from "@/core/data";
import { cn } from "@/lib/utils";

import { useProgress } from "../hooks/use-progress";
import { AveragesList } from "./averages-list";
import { ProgressChart } from "./progress-chart";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border-2 border-border bg-card p-3 text-center">
      <p className="text-3xl font-extrabold">{value}</p>
      <p className="text-sm font-bold text-muted-foreground">{label}</p>
    </div>
  );
}

export function reasonKey(reason: LocalLevelChange["reason"]) {
  return reason === "auto_up"
    ? "reasonAutoUp"
    : reason === "auto_down"
      ? "reasonAutoDown"
      : "reasonTherapist";
}

export function ProgressScreen() {
  const t = useTranslations("progress");
  const tl = useTranslations("level");
  const { loading, data } = useProgress();

  if (loading || !data) return <Skeleton className="h-96 w-full rounded-3xl" />;

  const { stats, dose } = data;

  if (stats.sessions === 0) {
    return (
      <section className="space-y-5 text-center">
        <Kiki pose="idle" className="mx-auto size-28" />
        <p className="text-lg">{t("empty")}</p>
        <Link
          href="/home"
          className={cn(buttonVariants({ variant: "pressable", size: "xl" }), "w-full")}
        >
          {t("emptyAction")}
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0">
      <section aria-labelledby="week-title" className="space-y-3">
        <h2 id="week-title" className="text-2xl font-extrabold">
          {t("thisWeek")}
        </h2>
        <Progress
          value={Math.min(100, (dose.daysPracticed / dose.target) * 100)}
          aria-label={t("daysOf", { days: dose.daysPracticed, target: dose.target })}
        />
        <p className="font-bold">
          {t("daysOf", { days: dose.daysPracticed, target: dose.target })}
        </p>
        <p className="text-muted-foreground">
          {t("minutesWeek", { minutes: dose.minutes })}
        </p>
      </section>

      <section aria-labelledby="last4-title" className="space-y-3">
        <h2 id="last4-title" className="text-2xl font-extrabold">
          {t("last4")}
        </h2>
        <div className="grid grid-cols-3 gap-3">
          <Stat label={t("sessions")} value={String(stats.sessions)} />
          <Stat label={t("minutes")} value={String(stats.minutes)} />
          <Stat
            label={t("average")}
            value={stats.avgPct === null ? "–" : `${stats.avgPct}%`}
          />
        </div>
      </section>

      {stats.series.length > 0 ? (
        <section aria-labelledby="chart-title" className="space-y-3 lg:col-span-2">
          <h2 id="chart-title" className="text-2xl font-extrabold">
            {t("chartTitle")}
          </h2>
          <ProgressChart series={stats.series} />
        </section>
      ) : null}

      <section aria-labelledby="avg-title" className="space-y-3">
        <h2 id="avg-title" className="text-2xl font-extrabold">
          {t("averagesTitle")}
        </h2>
        <AveragesList averages={stats.averages} />
        <p className="text-sm text-muted-foreground">
          {t("attempts", { count: stats.averages.attempts })}
        </p>
      </section>

      {stats.levelChanges.length > 0 ? (
        <section aria-labelledby="level-title" className="space-y-3">
          <h2 id="level-title" className="text-2xl font-extrabold">
            {t("levelHistory")}
          </h2>
          <ul className="space-y-2">
            {stats.levelChanges.map((c) => (
              <li key={c.id} className="rounded-2xl bg-muted p-3 font-bold">
                {t("levelChange", { from: tl(c.fromLevel), to: tl(c.toLevel) })}{" "}
                <span className="font-semibold text-muted-foreground">
                  ({t(reasonKey(c.reason))})
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Link
        href="/progress/summary"
        className={cn(
          buttonVariants({ variant: "pressable", size: "xl" }),
          "w-full text-center text-lg lg:col-span-2 lg:mx-auto lg:max-w-md",
        )}
      >
        {t("summaryLink")}
      </Link>
    </div>
  );
}
