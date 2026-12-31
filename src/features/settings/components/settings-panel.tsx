"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

import { type SettingsValues, useSettingsStore } from "../store";
import { DataControls } from "./data-controls";
import { GuideVolumeControl } from "./guide-volume-control";
import { LatencyCalibration } from "./latency-calibration";

interface ChoiceOption<T extends string> {
  value: T;
  label: string;
}

function ChoiceGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ChoiceOption<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-3">
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(option.value)}
            className={cn(
              "tap-target rounded-2xl border-2 px-3 py-2 text-base font-bold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring",
              checked
                ? "border-primary-pressed bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground hover:bg-muted",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Row({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-3xl border border-border bg-card p-5">
      <div>
        <h2 className="text-lg font-extrabold">{title}</h2>
        {hint ? <p className="mt-1 text-base text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function SettingsPanel() {
  const t = useTranslations("settings");
  const theme = useSettingsStore((s) => s.theme);
  const largeText = useSettingsStore((s) => s.largeText);
  const locale = useSettingsStore((s) => s.locale);
  const tapHand = useSettingsStore((s) => s.tapHand);
  const { setTheme, setLargeText, setLocale, setTapHand } = useSettingsStore.getState();

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
      <Row title={t("theme")}>
        <ChoiceGroup<SettingsValues["theme"]>
          label={t("theme")}
          value={theme}
          onChange={setTheme}
          options={[
            { value: "light", label: t("themeLight") },
            { value: "dark", label: t("themeDark") },
          ]}
        />
      </Row>

      <section className="rounded-3xl border border-border bg-card p-5">
        <div className="flex tap-target items-center justify-between gap-4">
          <div className="min-w-0">
            <Label htmlFor="large-text" className="text-lg font-extrabold">
              {t("largeText")}
            </Label>
            <p className="mt-1 text-base text-muted-foreground">{t("largeTextHint")}</p>
          </div>
          <Switch id="large-text" checked={largeText} onCheckedChange={setLargeText} />
        </div>
      </section>

      <Row title={t("language")}>
        <ChoiceGroup<SettingsValues["locale"]>
          label={t("language")}
          value={locale}
          onChange={setLocale}
          options={[
            { value: "id", label: t("languageId") },
            { value: "en", label: t("languageEn") },
          ]}
        />
      </Row>

      <Row title={t("tapHand")} hint={t("tapHandHint")}>
        <ChoiceGroup<SettingsValues["tapHand"]>
          label={t("tapHand")}
          value={tapHand}
          onChange={setTapHand}
          options={[
            { value: "left", label: t("tapLeft") },
            { value: "right", label: t("tapRight") },
          ]}
        />
      </Row>

      <GuideVolumeControl />
      <LatencyCalibration />
      <Row title={t("voiceNotice")} hint={t("voiceNoticeBody")}>
        {null}
      </Row>
      <DataControls />
    </div>
  );
}
