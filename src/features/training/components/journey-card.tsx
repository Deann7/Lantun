"use client";

import { Check, ChevronRight, Lock, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getJourney, PROGRAM_REVIEWED } from "@/content";
import { useDataStore, useStoreQuery } from "@/core/data";
import {
  currentDay,
  dayStates,
  type DayStatus,
  type Level,
  nextQuest,
  questHref,
} from "@/core/domain";
import { cn } from "@/lib/utils";

function StatusIcon({ status }: { status: DayStatus }) {
  if (status === "locked") return <Lock className="size-4" aria-hidden="true" />;
  if (status === "completed") return <Check className="size-4" aria-hidden="true" />;
  if (status === "review") return <RotateCcw className="size-4" aria-hidden="true" />;
  return null;
}

export function JourneyCard({
  level,
  unlockedDay,
}: {
  level: Level;
  unlockedDay: number;
}) {
  const t = useTranslations("journey");
  const store = useDataStore();
  const questsQuery = useStoreQuery((s) => s.quests.list());
  const days = useMemo(() => getJourney(level), [level]);
  const [picked, setPicked] = useState<number | null>(null);

  const progress = useMemo(
    () => new Map((questsQuery.data ?? []).map((p) => [p.questId, p])),
    [questsQuery.data],
  );
  const states = useMemo(
    () => dayStates(days, progress, unlockedDay),
    [days, progress, unlockedDay],
  );

  if (questsQuery.loading) return <Skeleton className="h-72 w-full rounded-3xl" />;
  if (days.length === 0) return null;

  const current = currentDay(states);
  const selected = picked ?? current;
  const day = days.find((d) => d.day === selected) ?? days[0];
  const state = states.find((s) => s.day === selected) ?? states[0];
  if (!day || !state) return null;

  const next = nextQuest(day, progress);
  const lastDay = days[days.length - 1]?.day === day.day;
  const locked = state.status === "locked";

  return (
    <section
      aria-labelledby="journey-title"
      className="animate-rise space-y-4 rounded-[2rem] border-2 border-border bg-card p-5"
    >
      <div>
        <h2 id="journey-title" className="text-xl font-extrabold">
          {t("title")}
        </h2>
        {PROGRAM_REVIEWED ? null : (
          <p className="mt-1 text-sm text-muted-foreground">{t("note")}</p>
        )}
      </div>

      <ul className="flex gap-2 overflow-x-auto pb-1" aria-label={t("title")}>
        {states.map((s) => (
          <li key={s.day}>
            <button
              type="button"
              onClick={() => setPicked(s.day)}
              aria-pressed={s.day === selected}
              aria-label={t("dayAria", { day: s.day, status: t(`status.${s.status}`) })}
              className={cn(
                "flex tap-target min-w-20 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-3 py-2 text-base font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring",
                s.day === selected
                  ? "border-primary-pressed bg-primary text-primary-foreground"
                  : s.status === "locked"
                    ? "border-border bg-muted text-muted-foreground"
                    : "border-input bg-card hover:bg-muted",
              )}
            >
              <span>{t("dayLabel", { day: s.day })}</span>
              <StatusIcon status={s.status} />
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-1">
        <h3 className="text-lg font-extrabold">{day.title}</h3>
        <p className="text-muted-foreground">{day.focus}</p>
        <p className="text-sm font-bold" aria-live="polite">
          {t("progress", { done: state.done, total: state.total })}
        </p>
      </div>

      <ul className="space-y-2">
        {day.quests.map((quest) => {
          const done = progress.has(quest.id);
          const row = (
            <>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-full border-2",
                  done
                    ? "border-primary-pressed bg-primary text-primary-foreground"
                    : "border-input",
                )}
              >
                {done ? <Check className="size-4" /> : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold">{quest.title}</span>
                <span className="block text-sm text-muted-foreground">
                  {quest.competency} · {t("minutes", { min: quest.estimatedMinutes })}
                </span>
              </span>
              <span className="sr-only">{done ? t("questDone") : t("questTodo")}</span>
              {locked ? null : (
                <ChevronRight
                  className="size-5 text-muted-foreground"
                  aria-hidden="true"
                />
              )}
            </>
          );
          return (
            <li key={quest.id}>
              {locked ? (
                <div className="flex min-h-16 items-center gap-3 rounded-2xl bg-muted p-3 opacity-70">
                  {row}
                </div>
              ) : (
                <Link
                  href={questHref(quest)}
                  className="flex min-h-16 items-center gap-3 rounded-2xl border-2 border-border p-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
                >
                  {row}
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      {state.status === "review" ? (
        <p className="rounded-2xl bg-secondary p-3 text-secondary-foreground">
          {t("reviewHint")}
        </p>
      ) : null}

      {locked ? (
        <div className="space-y-3 rounded-2xl bg-muted p-4">
          <p>{t("lockedBody")}</p>
          <Button
            variant="outline"
            size="xl"
            className="w-full"
            onClick={() =>
              void store.profile.update({
                journeyUnlockedDay: Math.max(unlockedDay, day.day),
              })
            }
          >
            {t("unlock")}
          </Button>
        </div>
      ) : next ? (
        <Link
          href={questHref(next)}
          className={cn(buttonVariants({ variant: "pressable", size: "xl" }), "w-full")}
        >
          {state.done > 0 ? t("continue") : t("start")}
        </Link>
      ) : (
        <p className="rounded-2xl bg-accent p-3 font-bold text-accent-foreground">
          {lastDay ? t("programDone") : t("allDone")}
        </p>
      )}
    </section>
  );
}
