import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { PracticeSpeed } from "@/core/domain";
import { defaultLocale, type Locale } from "@/i18n/config";

export type ThemeMode = "light" | "dark";
export type TapHand = "left" | "right";
/** Minutes of active practice before a rest reminder; 0 turns reminders off. */
export type ReminderMinutes = 0 | 5 | 10 | 15;

export interface SettingsValues {
  theme: ThemeMode;
  largeText: boolean;
  locale: Locale;
  tapHand: TapHand;
  latencyMs: number;
  /** null means "use the level default". */
  guideVolume: number | null;
  practiceSpeed: PracticeSpeed;
  reminderMinutes: ReminderMinutes;
}

export interface SettingsState extends SettingsValues {
  hydrated: boolean;
  setTheme: (theme: ThemeMode) => void;
  setLargeText: (largeText: boolean) => void;
  setLocale: (locale: Locale) => void;
  setTapHand: (tapHand: TapHand) => void;
  setLatencyMs: (latencyMs: number) => void;
  setGuideVolume: (guideVolume: number | null) => void;
  setPracticeSpeed: (practiceSpeed: PracticeSpeed) => void;
  setReminderMinutes: (reminderMinutes: ReminderMinutes) => void;
}

export const SETTINGS_STORAGE_KEY = "lantun-settings";

const noopStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

export const defaultSettings: SettingsValues = {
  theme: "light",
  largeText: false,
  locale: defaultLocale,
  tapHand: "left",
  latencyMs: 0,
  guideVolume: null,
  practiceSpeed: 1,
  reminderMinutes: 10,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,
      hydrated: false,
      setTheme: (theme) => set({ theme }),
      setLargeText: (largeText) => set({ largeText }),
      setLocale: (locale) => set({ locale }),
      setTapHand: (tapHand) => set({ tapHand }),
      setLatencyMs: (latencyMs) => set({ latencyMs }),
      setGuideVolume: (guideVolume) => set({ guideVolume }),
      setPracticeSpeed: (practiceSpeed) => set({ practiceSpeed }),
      setReminderMinutes: (reminderMinutes) => set({ reminderMinutes }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? noopStorage : window.localStorage,
      ),
      // Rehydrated after mount by SettingsSync so server and client markup match.
      skipHydration: true,
      partialize: ({
        theme,
        largeText,
        locale,
        tapHand,
        latencyMs,
        guideVolume,
        practiceSpeed,
        reminderMinutes,
      }) => ({
        theme,
        largeText,
        locale,
        tapHand,
        latencyMs,
        guideVolume,
        practiceSpeed,
        reminderMinutes,
      }),
      onRehydrateStorage: () => () => useSettingsStore.setState({ hydrated: true }),
    },
  ),
);
