"use client";

import { useTranslations } from "next-intl";

import { Switch } from "@/components/ui/switch";

import { useSettingsStore } from "../store";

export function GuideVolumeControl() {
  const t = useTranslations("settings");
  const guideVolume = useSettingsStore((s) => s.guideVolume);
  const setGuideVolume = useSettingsStore((s) => s.setGuideVolume);
  const auto = guideVolume === null;
  const percent = Math.round((guideVolume ?? 0.5) * 100);

  return (
    <section className="space-y-4 rounded-3xl border border-border bg-card p-5">
      <div>
        <h2 className="text-lg font-extrabold">{t("guideVolume")}</h2>
        <p className="mt-1 text-base text-muted-foreground">{t("guideVolumeHint")}</p>
      </div>
      <div className="flex tap-target items-center justify-between gap-4">
        <label htmlFor="guide-auto" className="text-base font-bold">
          {t("guideAuto")}
        </label>
        <Switch
          id="guide-auto"
          checked={auto}
          onCheckedChange={(checked) => setGuideVolume(checked ? null : 0.5)}
        />
      </div>
      <div className="flex items-center gap-4">
        <input
          type="range"
          aria-label={t("guideVolume")}
          disabled={auto}
          min={0}
          max={100}
          step={5}
          value={percent}
          onChange={(e) => setGuideVolume(Number(e.target.value) / 100)}
          className="h-14 flex-1 cursor-pointer accent-primary-pressed disabled:cursor-not-allowed disabled:opacity-50"
        />
        <span className="w-14 text-right text-lg font-extrabold">
          {auto ? "–" : `${percent}%`}
        </span>
      </div>
    </section>
  );
}
