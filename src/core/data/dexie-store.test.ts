import "fake-indexeddb/auto";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { createDexieStore } from "./dexie-store";
import type { LantunStore } from "./repositories";
import type { LocalAttempt, LocalSession } from "./types";

const session = (over: Partial<LocalSession> = {}): LocalSession => ({
  id: "s1",
  mode: "karaoke",
  level: "A",
  songId: "lagu-pagi",
  phraseId: null,
  mood: "good",
  startedAt: 100,
  endedAt: null,
  scorePct: null,
  latencyMs: 0,
  updatedAt: 100,
  syncedInsertAt: null,
  syncedAt: null,
  ...over,
});

const attempt = (over: Partial<LocalAttempt> = {}): LocalAttempt => ({
  id: "a1",
  sessionId: "s1",
  phraseId: "a-minum",
  step: 4,
  support: "independent",
  rhythm: 2,
  intonation: null,
  clarity: null,
  hasRecording: true,
  createdAt: 200,
  therapistNote: null,
  reviewedAt: null,
  recordingPath: null,
  updatedAt: 200,
  syncedInsertAt: null,
  syncedAt: null,
  ...over,
});

let store: LantunStore;
let n = 0;

beforeEach(() => {
  store = createDexieStore(`lantun-test-${n++}`);
});

describe("dexie store", () => {
  it("stores sessions oldest first and patches them without touching key fields", async () => {
    await store.sessions.create(session({ id: "late", startedAt: 300 }));
    await store.sessions.create(session({ id: "early", startedAt: 100 }));
    await store.sessions.update("early", { scorePct: 80, endedAt: 500 });

    const list = await store.sessions.list();
    expect(list.map((s) => s.id)).toEqual(["early", "late"]);
    expect(list[0]).toMatchObject({ scorePct: 80, endedAt: 500, startedAt: 100 });
  });

  it("saves an attempt together with its recording and marks the upload", async () => {
    await store.sessions.create(session());
    await store.attempts.add(attempt(), {
      blob: new Blob(["x"], { type: "audio/webm" }),
      mimeType: "audio/webm",
      ext: "webm",
      durationMs: 1200,
    });

    expect(await store.attempts.listBySession("s1")).toHaveLength(1);
    expect((await store.attempts.getRecording("a1"))?.uploadedAt).toBeNull();
    await store.attempts.markRecordingUploaded("a1", 999);
    expect((await store.attempts.getRecording("a1"))?.uploadedAt).toBe(999);
  });

  it("notifies subscribers after writes and stops after unsubscribe", async () => {
    const listener = vi.fn();
    const off = store.subscribe(listener);
    await store.sessions.create(session());
    expect(listener).toHaveBeenCalledTimes(1);
    off();
    await store.sessions.update("s1", { scorePct: 10 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("keeps one community feed per section and wipes it with the rest", async () => {
    const post = (id: string, section: "cerita" | "ilmu", publishedAt: string) => ({
      id,
      section,
      title: id,
      body: "Isi tulisan",
      authorAlias: "Anggota Lantun",
      isSample: false,
      isVerifiedProfessional: false,
      replyCount: 0,
      publishedAt,
      cachedAt: 1,
    });
    await store.community.replaceFeed("cerita", [
      post("old", "cerita", "2026-01-01"),
      post("new", "cerita", "2026-02-01"),
    ]);
    await store.community.replaceFeed("ilmu", [post("tip", "ilmu", "2026-01-05")]);
    await store.community.replaceFeed("cerita", [post("new", "cerita", "2026-02-01")]);

    expect((await store.community.listFeed("cerita")).map((p) => p.id)).toEqual(["new"]);
    expect((await store.community.listFeed("ilmu")).map((p) => p.id)).toEqual(["tip"]);

    await store.clearAll();
    expect(await store.community.listFeed("ilmu")).toEqual([]);
  });

  it("keeps quest progress, replaces a repeated quest and wipes it on request", async () => {
    const done = (scorePct: number) => ({
      questId: "a-d1-q1",
      completedAt: 1,
      sessionId: "s1",
      attempts: 4,
      scorePct,
    });
    await store.quests.save(done(40));
    await store.quests.save(done(90));

    expect(await store.quests.list()).toEqual([done(90)]);
    await store.clearAll();
    expect(await store.quests.list()).toEqual([]);
  });

  it("replaces the board and clears everything on request", async () => {
    await store.board.replaceAll([
      { phraseId: "x", bestAttemptId: null, pinned: false, sortOrder: 0 },
    ]);
    await store.board.replaceAll([
      { phraseId: "y", bestAttemptId: "a1", pinned: true, sortOrder: 1 },
    ]);
    expect((await store.board.list()).map((b) => b.phraseId)).toEqual(["y"]);

    await store.sessions.create(session());
    await store.clearAll();
    expect(await store.sessions.list()).toEqual([]);
    expect(await store.board.list()).toEqual([]);
  });
});
