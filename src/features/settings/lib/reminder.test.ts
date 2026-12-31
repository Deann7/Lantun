import { describe, expect, it } from "vitest";

import { advanceActiveTime, IDLE_LIMIT_MS, nextMessageIndex, shouldRemind } from "./reminder";

const start = { lastTickMs: 0, activeMs: 0 };

describe("advanceActiveTime", () => {
  it("counts time while the app is visible and used", () => {
    const next = advanceActiveTime(start, { nowMs: 1000, visible: true, lastInteractionMs: 900 });
    expect(next).toEqual({ lastTickMs: 1000, activeMs: 1000 });
  });

  it("does not count a hidden tab or an idle person", () => {
    expect(
      advanceActiveTime(start, { nowMs: 1000, visible: false, lastInteractionMs: 900 }).activeMs,
    ).toBe(0);
    expect(
      advanceActiveTime(start, { nowMs: IDLE_LIMIT_MS + 1, visible: true, lastInteractionMs: 0 })
        .activeMs,
    ).toBe(0);
  });

  it("never jumps ahead after a long pause between updates", () => {
    const next = advanceActiveTime(start, {
      nowMs: 600_000,
      visible: true,
      lastInteractionMs: 599_000,
    });
    expect(next.activeMs).toBe(2000);
  });
});

describe("shouldRemind", () => {
  const due = {
    intervalMinutes: 10,
    activeMs: 600_000,
    lastReminderActiveMs: 0,
    nowMs: 1_000_000,
    snoozedUntilMs: 0,
    busy: false,
  };

  it("is due after a full interval of active time", () => {
    expect(shouldRemind(due)).toBe(true);
    expect(shouldRemind({ ...due, activeMs: 599_999 })).toBe(false);
  });

  it("waits while recording or sound is in progress, while snoozed, and when turned off", () => {
    expect(shouldRemind({ ...due, busy: true })).toBe(false);
    expect(shouldRemind({ ...due, snoozedUntilMs: due.nowMs + 1 })).toBe(false);
    expect(shouldRemind({ ...due, intervalMinutes: 0 })).toBe(false);
  });

  it("measures the next interval from the last reminder", () => {
    expect(shouldRemind({ ...due, lastReminderActiveMs: 600_000 })).toBe(false);
    expect(shouldRemind({ ...due, activeMs: 1_200_000, lastReminderActiveMs: 600_000 })).toBe(
      true,
    );
  });
});

describe("nextMessageIndex", () => {
  it("never repeats the previous message", () => {
    for (let previous = 0; previous < 3; previous++) {
      for (const r of [0, 0.34, 0.67, 0.99]) {
        expect(nextMessageIndex(previous, () => r)).not.toBe(previous);
      }
    }
  });
});
