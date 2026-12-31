"use client";

import { useTranslations } from "next-intl";

import type { AttemptAverages } from "../lib/stats";

export function AveragesList({ averages }: { averages: AttemptAverages }) {
  const t = useTranslations("progress");
  const rows = [
    { key: "rhythm", value: averages.rhythmPct },
    { key: "intonation", value: averages.intonationPct },
    { key: "clarity", value: averages.clarityPct },
    { key: "independent", value: averages.independentShare },
  ] as const;

  return (
    <dl className="grid grid-cols-2 gap-3">
      {rows.map(({ key, value }) => (
        <div key={key} className="rounded-2xl bg-muted p-3">
          <dt className="text-sm font-bold text-muted-foreground">{t(key)}</dt>
          <dd className="text-2xl font-extrabold">
            {value === null ? "–" : `${value}%`}
          </dd>
        </div>
      ))}
    </dl>
  );
}
