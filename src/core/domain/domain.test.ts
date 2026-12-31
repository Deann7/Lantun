import { describe, expect, it } from "vitest";

import { phrases, songs } from "@/content";

import { deriveBoardItems, isMastered, pickBestAttempt } from "./board";
import { ageProximityScore, recommendSongs } from "./recommendation";
import type { AttemptRecord } from "./types";

describe("recommendSongs", () => {
  const base = {
    level: "B" as const,
    birthYear: 1955,
    favoriteGenres: [],
    favoriteArtists: [],
  };

  it("only offers songs of the patient's level and returns at most three", () => {
    const result = recommendSongs({ songs, phrases, profile: base, history: [], now: 0 });
    expect(result).toHaveLength(3);
    expect(result.every((r) => r.song.level === "B")).toBe(true);
  });

  it("ranks a favourite genre first and explains why", () => {
    const result = recommendSongs({
      songs,
      phrases,
      profile: { ...base, favoriteGenres: ["keroncong"], birthYear: null },
      history: [],
      now: 0,
    });
    expect(result[0]?.song.genre).toBe("keroncong");
    expect(result[0]?.reasons).toContain("genre");
  });

  it("matches favourite artists by style and prefers songs from the 15–30 age window", () => {
    expect(ageProximityScore(1950, { eraFrom: 1965, eraTo: 1980 } as never)).toBe(1);
    expect(ageProximityScore(1950, { eraFrom: 2000, eraTo: 2010 } as never)).toBe(0);
    expect(ageProximityScore(null, { eraFrom: 1965, eraTo: 1980 } as never)).toBe(0);
    const result = recommendSongs({
      songs,
      phrases,
      profile: { ...base, favoriteArtists: ["rhoma irama"], birthYear: null },
      history: [],
      now: 0,
    });
    expect(result[0]?.reasons).toContain("artist");
  });

  it("falls back to easier songs when a level has too few", () => {
    const only = songs.filter((s) => s.level === "A" || s.id === "segelas-air");
    const result = recommendSongs({
      songs: only,
      phrases,
      profile: { ...base, level: "C" },
      history: [],
      now: 0,
    });
    expect(result.length).toBe(3);
  });
});

const attempt = (over: Partial<AttemptRecord>): AttemptRecord => ({
  id: "a1",
  sessionId: "s1",
  phraseId: "p1",
  step: 4,
  support: "independent",
  rhythm: 2,
  intonation: null,
  clarity: 2,
  hasRecording: true,
  createdAt: 1,
  ...over,
});

describe("phrase board", () => {
  it("masters a phrase only when independent, clear and rhythmic", () => {
    expect(isMastered(attempt({}))).toBe(true);
    expect(isMastered(attempt({ support: "partial" }))).toBe(false);
    expect(isMastered(attempt({ clarity: 1 }))).toBe(false);
    expect(isMastered(attempt({ clarity: 1, therapistClarity: 2 }))).toBe(true);
  });

  it("picks the best recorded attempt, newest on ties", () => {
    const best = pickBestAttempt([
      attempt({ id: "old", createdAt: 1 }),
      attempt({ id: "new", createdAt: 5 }),
      attempt({ id: "worse", clarity: 1, createdAt: 9 }),
      attempt({ id: "silent", hasRecording: false, createdAt: 99 }),
    ]);
    expect(best?.id).toBe("new");
  });

  it("derives items for mastered phrases and keeps pinned order", () => {
    const items = deriveBoardItems(
      [attempt({ phraseId: "x" }), attempt({ id: "b", phraseId: "y", clarity: 0 })],
      [{ phraseId: "z", bestAttemptId: null, pinned: true, sortOrder: 0 }],
    );
    expect(items.map((i) => i.phraseId)).toEqual(["z", "x"]);
  });
});

describe("content", () => {
  it("is consistent: every level has songs and every phrase has a stressed syllable", () => {
    for (const level of ["A", "B", "C"] as const) {
      expect(songs.filter((s) => s.level === level).length).toBeGreaterThanOrEqual(3);
    }
    expect(phrases.every((p) => p.stressIndices.length > 0)).toBe(true);
  });
});
