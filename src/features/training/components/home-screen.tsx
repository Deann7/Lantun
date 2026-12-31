"use client";

import { ChevronRight, Info, Play } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { Kiki } from "@/components/brand";
import { Collapsible } from "@/components/common/collapsible";
import { DoseRing } from "@/components/common/dose-ring";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { phrases, songs } from "@/content";
import { useStoreQuery } from "@/core/data";
import { recommendSongs } from "@/core/domain";
import { weekDose } from "@/features/progress/lib/stats";
import { cn } from "@/lib/utils";

import { FeedbackCard } from "./feedback-card";
import { JourneyCard } from "./journey-card";
export function HomeScreen() {
  const t = useTranslations("home");
  const tl = useTranslations("level");
  const tg = useTranslations("genres");
  const profileQuery = useStoreQuery((s) => s.profile.get());
  const historyQuery = useStoreQuery((s) => s.sessions.list());
  const profile = profileQuery.data ?? null;
  const history = historyQuery.data;
  const [now] = useState(() => Date.now());

  const recommendations = useMemo(() => {
    if (!profile || !history) return [];
    return recommendSongs({
      songs,
      phrases,
      profile: {
        level: profile.level,
        birthYear: profile.birthYear,
        favoriteGenres: profile.favoriteGenres,
        favoriteArtists: profile.favoriteArtists,
      },
      history: history.map((s) => ({
        id: s.id,
        level: s.level,
        mode: s.mode,
        songId: s.songId,
        startedAt: s.startedAt,
        scorePct: s.scorePct,
      })),
      now,
    });
  }, [profile, history, now]);

  if (profileQuery.loading || historyQuery.loading) {
    return <Skeleton className="h-96 w-full rounded-3xl" />;
  }

  if (!profile) {
    return (
      <section className="mt-6 space-y-6 rounded-[2rem] bg-secondary p-8 text-center text-secondary-foreground lg:mx-auto lg:max-w-2xl lg:p-12">
        <Kiki pose="wave" className="mx-auto size-36" />
        <h1 className="text-3xl font-extrabold tracking-tight">{t("setup")}</h1>
        <p className="text-lg">{t("setupBody")}</p>
        <Link
          href="/onboarding"
          className={cn(buttonVariants({ variant: "pressable", size: "xl" }), "w-full")}
        >
          {t("setupAction")}
        </Link>
      </section>
    );
  }

  const dose = weekDose(history ?? [], now);
  const doseLabel = t("daysShort", { days: dose.daysPracticed, target: dose.target });
  const weekMessage =
    dose.daysPracticed === 0
      ? t("weekZero")
      : dose.daysPracticed >= dose.target
        ? t("weekAll")
        : t("weekSome", { days: dose.daysPracticed });

  const [featured, ...others] = recommendations;
  const showSongs = profile.mode !== "rhythm";
  const showRhythm = profile.mode !== "karaoke";
  const rhythmPhrases = phrases
    .filter((p) => p.level === profile.level && p.functional)
    .slice(0, 6);

  return (
    <div className="space-y-8 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-10 lg:space-y-0">
      <div className="space-y-8">
        <section
          aria-labelledby="hello"
          className="relative animate-rise overflow-hidden rounded-[2rem] bg-secondary p-5 text-secondary-foreground"
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <h1
                id="hello"
                className="text-3xl font-extrabold tracking-tight text-balance"
              >
                {t("hello", { alias: profile.alias })}
              </h1>
              <p className="inline-block rounded-full bg-card/70 px-3 py-1 text-sm font-bold text-card-foreground">
                {t("levelLine", { level: tl(profile.level) })}
              </p>
            </div>
            <Kiki pose="wave" className="size-28 shrink-0" />
          </div>
          <div className="mt-4 flex items-center gap-4 rounded-2xl bg-card/70 p-3 text-card-foreground">
            <div className="relative">
              <DoseRing
                value={dose.daysPracticed / dose.target}
                label={doseLabel}
                className="size-16"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center text-sm font-extrabold"
              >
                {dose.daysPracticed}/{dose.target}
              </span>
            </div>
            <div className="min-w-0 text-base">
              <p className="font-extrabold">{t("week")}</p>
              <p>{weekMessage}</p>
            </div>
          </div>
        </section>

        <JourneyCard
          level={profile.level}
          unlockedDay={profile.journeyUnlockedDay ?? 0}
        />
        <FeedbackCard />

        {showSongs && featured ? (
          <section
            aria-labelledby="featured"
            className="animate-rise space-y-3"
            style={{ "--i": 1 } as React.CSSProperties}
          >
            <h2 id="featured" className="text-xl font-extrabold">
              {t("recommended")}
            </h2>
            <Link
              href={`/train/${featured.song.id}`}
              className="block pressable rounded-[2rem] bg-primary p-5 text-primary-foreground outline-none"
            >
              <span className="flex items-start justify-between gap-3">
                <span className="text-3xl leading-tight font-extrabold text-balance">
                  {featured.song.title}
                </span>
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-background text-foreground">
                  <Play className="size-6 fill-current" aria-hidden="true" />
                  <span className="sr-only">{t("start")}</span>
                </span>
              </span>
              <span className="mt-2 flex flex-wrap items-center gap-2 text-sm font-bold">
                <span className="rounded-full bg-card px-3 py-1 text-card-foreground">
                  {tg(featured.song.genre)}
                </span>
                <span>
                  {t("songMeta", {
                    bpm: featured.song.bpm,
                    count: featured.song.phraseIds.length,
                  })}
                </span>
              </span>
              <ul className="mt-3 space-y-1 text-base font-semibold">
                {featured.reasons.map((r) => (
                  <li key={r}>• {t(`reasons.${r}`)}</li>
                ))}
              </ul>
            </Link>
          </section>
        ) : null}
      </div>

      <div className="space-y-8">
        {showSongs && others.length > 0 ? (
          <section
            aria-labelledby="others"
            className="animate-rise space-y-3"
            style={{ "--i": 2 } as React.CSSProperties}
          >
            <h2 id="others" className="text-xl font-extrabold">
              {t("others")}
            </h2>
            <ul className="space-y-3">
              {others.map(({ song, reasons }) => (
                <li key={song.id}>
                  <Link
                    href={`/train/${song.id}`}
                    className="flex min-h-20 items-center gap-3 rounded-3xl border-2 border-border bg-card p-4 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-xl font-extrabold">{song.title}</span>
                      <span className="block text-sm font-semibold text-muted-foreground">
                        {tg(song.genre)} ·{" "}
                        {t("songMeta", { bpm: song.bpm, count: song.phraseIds.length })}
                      </span>
                      {reasons[0] ? (
                        <span className="mt-1 block text-sm">
                          {t(`reasons.${reasons[0]}`)}
                        </span>
                      ) : null}
                    </span>
                    <ChevronRight
                      className="size-6 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {showRhythm ? (
          <section
            aria-labelledby="rhythm-title"
            className="animate-rise space-y-3"
            style={{ "--i": 3 } as React.CSSProperties}
          >
            <div>
              <h2 id="rhythm-title" className="text-xl font-extrabold">
                {t("rhythmTitle")}
              </h2>
              <p className="text-muted-foreground">{t("rhythmHint")}</p>
            </div>
            <ul className="flex flex-wrap gap-3">
              {rhythmPhrases.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/rhythm/${p.id}`}
                    className="inline-flex tap-target items-center rounded-full border-2 border-input bg-card px-5 py-3 text-lg font-bold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
                  >
                    {p.text}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section
          className="animate-rise"
          style={{ "--i": 4 } as React.CSSProperties}
        >
          <Collapsible label={t("info")} icon={<Info className="size-5" />} defaultOpen>
            <div className="space-y-1 rounded-3xl bg-muted p-4 text-base">
              <p>{t("dose")}</p>
              <p>{t("checkup")}</p>
            </div>
          </Collapsible>
        </section>
      </div>
    </div>
  );
}
