"use client";

import { useLocale, useTranslations } from "next-intl";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

import type { SeriesPoint } from "../lib/stats";

export function ProgressChart({ series }: { series: readonly SeriesPoint[] }) {
  const t = useTranslations("progress");
  const locale = useLocale();
  const format = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
  const data = series.map((p) => ({ label: format.format(p.startedAt), pct: p.pct }));

  return (
    <div role="img" aria-label={t("chartLabel")} className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 80, 100]}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            unit="%"
          />
          <Line
            type="monotone"
            dataKey="pct"
            stroke="var(--primary-pressed)"
            strokeWidth={3}
            dot={{
              r: 4,
              fill: "var(--primary)",
              stroke: "var(--primary-pressed)",
              strokeWidth: 2,
            }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
