import { describe, expect, it } from "vitest";

import type { LocalAttempt, LocalSession } from "@/core/data";

import { buildProgressStats, summarizeAttempts, weekDose } from "./stats";

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 29, 12, 0, 0).getTime();

const session = (
  id: string,
  daysAgo: number,
  minutes: number,
  scorePct: number | null,
): LocalSession => {
  const startedAt = NOW - daysAgo * DAY;
  return {
    id,
    mode: "karaoke",
    level: "A",
    songId: null,
    phraseId: null,
    mood: "good",
    startedAt,
    endedAt: startedAt + minutes * 60_000,
    scorePct,
    latencyMs: 0,
    updatedAt: startedAt,
    syncedInsertAt: null,
    syncedAt: null,
  };
};

const attempt = (sessionId: string, over: Partial<LocalAttempt> = {}): LocalAttempt => ({
  id: `${sessionId}-a`,
  sessionId,
  phraseId: "p",
  step: 4,
  support: "independent",
  rhythm: 2,
  intonation: 1,
  clarity: 2,
  hasRecording: false,
  createdAt: 0,
  therapistNote: null,
  reviewedAt: null,
  recordingPath: null,
  updatedAt: 0,
  syncedInsertAt: null,
  syncedAt: null,
  ...over,
});

describe("progress stats", () => {
  const sessions = [
    session("old", 40, 20, 90),
    session("a", 6, 15, 60),
    session("b", 6, 10, 80),
    session("c", 1, 20, null),
  ];

  it("counts only recent finished sessions and averages scored ones", () => {
    const stats = buildProgressStats(sessions, [], [], NOW);
    expect(stats).toMatchObject({ sessions: 3, minutes: 45, activeDays: 2, avgPct: 70 });
    expect(stats.series).toHaveLength(2);
  });

  it("averages attempt scores, preferring the therapist's clarity", () => {
    const averages = summarizeAttempts([
      attempt("a"),
      attempt("a", {
        id: "x",
        clarity: 0,
        therapistClarity: 2,
        support: "partial",
        intonation: null,
      }),
    ]);
    expect(averages).toEqual({
      rhythmPct: 100,
      intonationPct: 50,
      clarityPct: 100,
      independentShare: 50,
      attempts: 2,
    });
  });

  it("measures the week against the five-day suggestion", () => {
    expect(weekDose(sessions, NOW)).toEqual({ daysPracticed: 2, target: 5, minutes: 45 });
  });

  it("handles no data", () => {
    expect(buildProgressStats([], [], [], NOW).avgPct).toBeNull();
    expect(summarizeAttempts([]).clarityPct).toBeNull();
  });
});
