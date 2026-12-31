"use client";

import { Bell, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import { useActivityStore } from "../lib/activity-store";
import {
  type ActiveTime,
  advanceActiveTime,
  nextMessageIndex,
  shouldRemind,
} from "../lib/reminder";
import { useSettingsStore } from "../store";

const TICK_MS = 1000;
const SNOOZE_MS = 5 * 60_000;
const MESSAGE_KEYS = ["rest1", "rest2", "rest3"] as const;

function soundIsPlaying(): boolean {
  if (typeof document === "undefined") return false;
  const media = Array.from(document.querySelectorAll<HTMLMediaElement>("audio,video"));
  const speaking = typeof speechSynthesis !== "undefined" && speechSynthesis.speaking;
  return speaking || media.some((el) => !el.paused && !el.ended && !el.muted);
}

/**
 * A gentle, dismissible rest reminder. It counts only active time (visible app, recent input),
 * stays away while an exercise, a recording, or any sound is in progress, and can be snoozed.
 */
export function RestReminder() {
  const t = useTranslations("reminder");
  const intervalMinutes = useSettingsStore((s) => s.reminderMinutes);
  const hydrated = useSettingsStore((s) => s.hydrated);
  const [message, setMessage] = useState<number | null>(null);
  const [minutes, setMinutes] = useState(0);

  const clock = useRef<ActiveTime>({ lastTickMs: 0, activeMs: 0 });
  const lastInteraction = useRef(0);
  const lastReminderAt = useRef(0);
  const snoozedUntil = useRef(0);
  const lastMessage = useRef<number | null>(null);
  const showing = useRef(false);

  useEffect(() => {
    const started = Date.now();
    if (clock.current.lastTickMs === 0) clock.current = { lastTickMs: started, activeMs: 0 };
    if (lastInteraction.current === 0) lastInteraction.current = started;
    const touch = () => {
      lastInteraction.current = Date.now();
    };
    const events = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));

    const timer = window.setInterval(() => {
      const now = Date.now();
      clock.current = advanceActiveTime(clock.current, {
        nowMs: now,
        visible: document.visibilityState === "visible",
        lastInteractionMs: lastInteraction.current,
      });
      if (showing.current) return;
      const due = shouldRemind({
        intervalMinutes,
        activeMs: clock.current.activeMs,
        lastReminderActiveMs: lastReminderAt.current,
        nowMs: now,
        snoozedUntilMs: snoozedUntil.current,
        busy: useActivityStore.getState().busy || soundIsPlaying(),
      });
      if (!due) return;
      showing.current = true;
      lastReminderAt.current = clock.current.activeMs;
      lastMessage.current = nextMessageIndex(lastMessage.current);
      setMinutes(Math.max(1, Math.round(clock.current.activeMs / 60_000)));
      setMessage(lastMessage.current);
    }, TICK_MS);

    return () => {
      window.clearInterval(timer);
      events.forEach((name) => window.removeEventListener(name, touch));
    };
  }, [intervalMinutes]);

  if (!hydrated || message === null) return null;

  const close = (snooze: boolean) => {
    if (snooze) snoozedUntil.current = Date.now() + SNOOZE_MS;
    showing.current = false;
    setMessage(null);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4 print:hidden">
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto flex w-full max-w-md animate-rise items-start gap-3 rounded-3xl border-2 border-border bg-card p-4 shadow-lg"
      >
        <Bell className="mt-1 size-6 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-lg font-bold">
            {t(MESSAGE_KEYS[message] ?? "rest1", { min: minutes })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="xl" className="text-base" onClick={() => close(true)}>
              {t("snooze")}
            </Button>
            <Button variant="ghost" size="xl" className="text-base" onClick={() => close(false)}>
              {t("dismiss")}
            </Button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => close(false)}
          aria-label={t("dismiss")}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
