import { describe, expect, it } from "vitest";

import {
  currentDay,
  dayStates,
  type JourneyDay,
  nextQuest,
  type Quest,
  questCompleted,
  questHref,
  type QuestProgress,
} from "./journey";

const quest = (id: string, over: Partial<Quest> = {}): Quest => ({
  id,
  day: 1,
  kind: "rhythm",
  title: id,
  description: "",
  competency: "",
  level: "A",
  songId: null,
  phraseId: "a-halo",
  referenceText: "Halo",
  estimatedMinutes: 3,
  minAttempts: 4,
  ...over,
});

const days: JourneyDay[] = [
  { day: 1, title: "1", focus: "", quests: [quest("q1"), quest("q2")] },
  { day: 2, title: "2", focus: "", quests: [quest("q3")] },
  { day: 3, title: "3", focus: "", quests: [quest("q4")] },
];

const done = (id: string, scorePct: number | null = 80): [string, QuestProgress] => [
  id,
  { questId: id, completedAt: 1, sessionId: "s", attempts: 4, scorePct },
];

const states = (ids: [string, QuestProgress][], unlockedUpTo = 0) =>
  dayStates(days, new Map(ids), unlockedUpTo).map((s) => s.status);

describe("dayStates", () => {
  it("opens only the first day at the start", () => {
    expect(states([])).toEqual(["available", "locked", "locked"]);
  });

  it("tracks partial progress and opens the next day when the previous is complete", () => {
    expect(states([done("q1")])).toEqual(["in_progress", "locked", "locked"]);
    expect(states([done("q1"), done("q2")])).toEqual([
      "completed",
      "available",
      "locked",
    ]);
  });

  it("only suggests a review for a low score and keeps the next day open", () => {
    expect(states([done("q1", 30), done("q2", 40)])).toEqual([
      "review",
      "available",
      "locked",
    ]);
  });

  it("lets a day be opened by hand without finishing the earlier ones", () => {
    expect(states([], 3)).toEqual(["available", "available", "available"]);
  });
});

describe("journey helpers", () => {
  it("points at the first open day with unfinished quests, or the last day when all are done", () => {
    const first = dayStates(days, new Map([done("q1"), done("q2")]));
    expect(currentDay(first)).toBe(2);
    const all = dayStates(
      days,
      new Map([done("q1"), done("q2"), done("q3"), done("q4")]),
    );
    expect(currentDay(all)).toBe(3);
  });

  it("finds the next unfinished quest", () => {
    const progress = new Map([done("q1")]);
    expect(nextQuest(days[0], progress)?.id).toBe("q2");
    expect(nextQuest(days[0], new Map([done("q1"), done("q2")]))).toBeNull();
  });

  it("builds links to the existing training screens", () => {
    expect(questHref(quest("a-d1-q1"))).toBe("/rhythm/a-halo?quest=a-d1-q1");
    expect(questHref(quest("a-d1-q3", { songId: "lagu-pagi", phraseId: null }))).toBe(
      "/train/lagu-pagi?quest=a-d1-q3",
    );
  });

  it("counts a quest as completed from the number of attempts", () => {
    expect(questCompleted({ minAttempts: 4 }, 3)).toBe(false);
    expect(questCompleted({ minAttempts: 4 }, 4)).toBe(true);
  });
});
