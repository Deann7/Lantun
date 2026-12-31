import { beforeEach, describe, expect, it } from "vitest";

import { defaultSettings, SETTINGS_STORAGE_KEY, useSettingsStore } from "./store";

describe("settings store", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.setState({ ...defaultSettings, hydrated: false });
  });

  it("starts with the documented defaults", () => {
    const state = useSettingsStore.getState();
    expect(state.theme).toBe("light");
    expect(state.largeText).toBe(false);
    expect(state.locale).toBe("id");
    expect(state.tapHand).toBe("left");
    expect(state.latencyMs).toBe(0);
    expect(state.guideVolume).toBeNull();
    expect(state.practiceSpeed).toBe(1);
    expect(state.reminderMinutes).toBe(10);
  });

  it("keeps the chosen practice speed and reminder interval", () => {
    const { setPracticeSpeed, setReminderMinutes } = useSettingsStore.getState();
    setPracticeSpeed(0.5);
    setReminderMinutes(0);
    const stored = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "null");
    expect(stored.state).toMatchObject({ practiceSpeed: 0.5, reminderMinutes: 0 });
  });

  it("persists changes to localStorage and restores them", async () => {
    const { setLargeText, setTapHand, setLocale } = useSettingsStore.getState();
    setLargeText(true);
    setTapHand("right");
    setLocale("en");

    const stored = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "null");
    expect(stored.state).toMatchObject({
      largeText: true,
      tapHand: "right",
      locale: "en",
    });
    expect(stored.state).not.toHaveProperty("hydrated");

    useSettingsStore.setState({ ...defaultSettings });
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(stored));
    await useSettingsStore.persist.rehydrate();

    const restored = useSettingsStore.getState();
    expect(restored.largeText).toBe(true);
    expect(restored.tapHand).toBe("right");
    expect(restored.locale).toBe("en");
    expect(restored.hydrated).toBe(true);
  });
});
