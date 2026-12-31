import { LEVEL_DOWN_PCT } from "./leveling";
import type { Level } from "./types";

export type QuestKind = "song" | "rhythm";

export interface Quest {
  id: string;
  /** Journey day this quest belongs to. */
  day: number;
  kind: QuestKind;
  title: string;
  description: string;
  /** Competency the quest practises, shown to caregivers and therapists. */
  competency: string;
  level: Level;
  songId: string | null;
  phraseId: string | null;
  referenceText: string;
  estimatedMinutes: number;
  /** Patient attempts a session needs before the quest counts as done. */
  minAttempts: number;
}

export interface JourneyDay {
  day: number;
  title: string;
  focus: string;
  quests: readonly Quest[];
}

export interface QuestProgress {
  questId: string;
  completedAt: number;
  sessionId: string;
  attempts: number;
  scorePct: number | null;
  /** When this completion reached the server; absent until synced. */
  syncedAt?: number | null;
}

export type DayStatus = "locked" | "available" | "in_progress" | "completed" | "review";

export interface DayState {
  day: number;
  status: DayStatus;
  done: number;
  total: number;
}

function isDayDone(
  day: JourneyDay,
  progress: ReadonlyMap<string, QuestProgress>,
): boolean {
  return day.quests.every((q) => progress.has(q.id));
}

function averagePct(
  day: JourneyDay,
  progress: ReadonlyMap<string, QuestProgress>,
): number | null {
  const values = day.quests
    .map((q) => progress.get(q.id)?.scorePct)
    .filter((v): v is number => typeof v === "number");
  return values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Status of every day. A day opens when the previous one is complete, or when the caregiver or
 * therapist opened it by hand (`unlockedUpTo`), so progress is never blocked for good. A low score
 * only suggests a review; it never locks the next day.
 */
export function dayStates(
  days: readonly JourneyDay[],
  progress: ReadonlyMap<string, QuestProgress>,
  unlockedUpTo = 0,
): DayState[] {
  return days.map((day, index) => {
    const done = day.quests.filter((q) => progress.has(q.id)).length;
    const total = day.quests.length;
    const previous = days[index - 1];
    const open =
      index === 0 ||
      day.day <= unlockedUpTo ||
      (previous && isDayDone(previous, progress));

    let status: DayStatus;
    if (total > 0 && done === total) {
      const avg = averagePct(day, progress);
      status = avg !== null && avg < LEVEL_DOWN_PCT ? "review" : "completed";
    } else if (!open && done === 0) {
      status = "locked";
    } else {
      status = done > 0 ? "in_progress" : "available";
    }
    return { day: day.day, status, done, total };
  });
}

/** First day that still has unfinished quests and can be opened; the last day when all are done. */
export function currentDay(states: readonly DayState[]): number {
  const open = states.find((s) => s.done < s.total && s.status !== "locked");
  return open?.day ?? states[states.length - 1]?.day ?? 1;
}

export function nextQuest(
  day: JourneyDay | undefined,
  progress: ReadonlyMap<string, QuestProgress>,
): Quest | null {
  return day?.quests.find((q) => !progress.has(q.id)) ?? null;
}

export function questHref(quest: Pick<Quest, "id" | "songId" | "phraseId">): string {
  const target = quest.songId
    ? `/train/${quest.songId}`
    : `/rhythm/${quest.phraseId ?? ""}`;
  return `${target}?quest=${encodeURIComponent(quest.id)}`;
}

export function questCompleted(
  quest: Pick<Quest, "minAttempts">,
  attemptCount: number,
): boolean {
  return attemptCount >= quest.minAttempts;
}
