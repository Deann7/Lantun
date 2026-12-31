"use client";

import { useMemo, useState } from "react";

import { useStoreQuery } from "@/core/data";

import { buildProgressStats, weekDose } from "../lib/stats";

export function useProgress() {
  const profile = useStoreQuery((s) => s.profile.get());
  const sessions = useStoreQuery((s) => s.sessions.list());
  const attempts = useStoreQuery((s) => s.attempts.listAll());
  const levels = useStoreQuery((s) => s.levelHistory.list());
  const [now] = useState(() => Date.now());

  const loading =
    profile.loading || sessions.loading || attempts.loading || levels.loading;

  const data = useMemo(() => {
    if (loading) return null;
    const allSessions = sessions.data ?? [];
    return {
      profile: profile.data ?? null,
      now,
      stats: buildProgressStats(allSessions, attempts.data ?? [], levels.data ?? [], now),
      dose: weekDose(allSessions, now),
    };
  }, [loading, profile.data, sessions.data, attempts.data, levels.data, now]);

  return { loading, data };
}
