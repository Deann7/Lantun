import "fake-indexeddb/auto";

import { beforeEach, describe, expect, it } from "vitest";

import { createDexieStore } from "./dexie-store";
import { closeStaleSessions, STALE_SESSION_MS } from "./maintenance";
import type { LantunStore } from "./repositories";
import type { LocalAttempt, LocalSession } from "./types";

const session = (over: Partial<LocalSession> = {}): LocalSession => ({
  id: "s1",
  mode: "karaoke",
  level: "A",
  songId: "lagu-pagi",
  phraseId: null,
  mood: "good",
  startedAt: 1000,
  endedAt: null,
  scorePct: null,
  latencyMs: 0,
  updatedAt: 1000,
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
  clarity: 2,
  hasRecording: false,
  createdAt: 2000,
  therapistNote: null,
  reviewedAt: null,
  recordingPath: null,
  updatedAt: 2000,
  syncedInsertAt: null,
  syncedAt: null,
  ...over,
});

let store: LantunStore;
let n = 0;

beforeEach(() => {
  store = createDexieStore(`lantun-maintenance-${n++}`);
});

describe("closeStaleSessions", () => {
  it("closes old unfinished sessions at their last attempt and scores them", async () => {
    await store.sessions.create(session());
    await store.attempts.add(attempt());

    const closed = await closeStaleSessions(store, 1000 + STALE_SESSION_MS);

    expect(closed).toBe(1);
    expect(await store.sessions.get("s1")).toMatchObject({
      endedAt: 2000,
      scorePct: 100,
    });
  });

  it("leaves recent and already finished sessions alone", async () => {
    await store.sessions.create(session({ id: "recent", startedAt: 5000 }));
    await store.sessions.create(session({ id: "done", endedAt: 1500 }));

    expect(await closeStaleSessions(store, 5000 + STALE_SESSION_MS - 1)).toBe(0);
    expect((await store.sessions.get("recent"))?.endedAt).toBeNull();
  });
});
