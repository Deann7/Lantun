"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { useEffect } from "react";

import { writeLocaleCookie } from "../locale-cookie";
import { useSettingsStore } from "../store";

export function SettingsSync() {
  const router = useRouter();
  const activeLocale = useLocale();
  const { setTheme } = useTheme();
  const hydrated = useSettingsStore((s) => s.hydrated);
  const theme = useSettingsStore((s) => s.theme);
  const largeText = useSettingsStore((s) => s.largeText);
  const tapHand = useSettingsStore((s) => s.tapHand);
  const locale = useSettingsStore((s) => s.locale);

  useEffect(() => {
    void useSettingsStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset.text = largeText ? "large" : "normal";
  }, [hydrated, largeText]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.dataset.hand = tapHand;
  }, [hydrated, tapHand]);

  useEffect(() => {
    if (hydrated) setTheme(theme);
  }, [hydrated, theme, setTheme]);

  useEffect(() => {
    if (!hydrated || locale === activeLocale) return;
    writeLocaleCookie(locale);
    router.refresh();
  }, [hydrated, locale, activeLocale, router]);

  return null;
}
