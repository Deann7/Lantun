"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import { useProgress } from "../hooks/use-progress";
import { AveragesList } from "./averages-list";
import { reasonKey } from "./progress-screen";

export function SummaryDocument() {
  const t = useTranslations("progress");
  const tl = useTranslations("level");
  const locale = useLocale();
  const { loading, data } = useProgress();

  if (loading || !data) return <Skeleton className="h-96 w-full rounded-3xl" />;

  const { stats, profile, now } = data;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
  const from = date.format(now - 28 * 86_400_000);
  const to = date.format(now);

  const text = [
    t("summaryTitle"),
    t("summaryFor", { alias: profile?.alias ?? "–" }),
    t("summaryPeriod", { from, to }),
    `${t("sessions")}: ${stats.sessions} · ${t("minutes")}: ${stats.minutes} · ${t("average")}: ${stats.avgPct ?? "–"}%`,
    `${t("rhythm")}: ${stats.averages.rhythmPct ?? "–"}% · ${t("intonation")}: ${stats.averages.intonationPct ?? "–"}% · ${t("clarity")}: ${stats.averages.clarityPct ?? "–"}%`,
    profile ? t("currentLevel", { level: tl(profile.level) }) : "",
    t("summaryNote"),
  ]
    .filter(Boolean)
    .join("\n");

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: t("summaryTitle"), text });
        return;
      } catch {
        return;
      }
    }
    await navigator.clipboard?.writeText(text);
    toast(t("copied"));
  }

  return (
    <article className="space-y-6">
      <div className="flex flex-wrap gap-3 print:hidden">
        <Button variant="pressable" size="xl" onClick={() => window.print()}>
          {t("print")}
        </Button>
        <Button variant="outline" size="xl" onClick={() => void share()}>
          {t("share")}
        </Button>
        <Link
          href="/progress"
          className="inline-flex min-h-14 items-center font-bold underline underline-offset-4"
        >
          {t("back")}
        </Link>
      </div>

      <header className="space-y-1 border-b border-border pb-4">
        <h1 className="text-3xl font-extrabold">{t("summaryTitle")}</h1>
        <p className="text-lg">{t("summaryFor", { alias: profile?.alias ?? "–" })}</p>
        <p>{t("summaryPeriod", { from, to })}</p>
        {profile ? (
          <p className="font-bold">{t("currentLevel", { level: tl(profile.level) })}</p>
        ) : null}
      </header>

      <section className="grid grid-cols-3 gap-3 text-center">
        {[
          [t("sessions"), String(stats.sessions)],
          [t("minutes"), String(stats.minutes)],
          [t("average"), stats.avgPct === null ? "–" : `${stats.avgPct}%`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border-2 border-border p-3">
            <p className="text-3xl font-extrabold">{value}</p>
            <p className="text-sm font-bold">{label}</p>
          </div>
        ))}
      </section>

      <AveragesList averages={stats.averages} />

      {stats.levelChanges.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xl font-extrabold">{t("levelHistory")}</h2>
          <ul className="space-y-1">
            {stats.levelChanges.map((c) => (
              <li key={c.id}>
                {new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
                  c.createdAt,
                )}
                : {t("levelChange", { from: tl(c.fromLevel), to: tl(c.toLevel) })} (
                {t(reasonKey(c.reason))})
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="space-y-2 border-t border-border pt-4 text-sm">
        <p>{t("summaryNote")}</p>
        <p className="font-bold">{t("checkup")}</p>
      </footer>
    </article>
  );
}
