import "fake-indexeddb/auto";

import { beforeEach, describe, expect, it } from "vitest";

import { createDexieStore } from "./dexie-store";
import type { LantunStore } from "./repositories";
import {
  type AttemptInsert,
  type QuestProgressInsert,
  type RemoteFeedback,
  type RemoteGateway,
  type RemotePlan,
  type RemoteReview,
  runSync,
  type SessionInsert,
} from "./sync";
import type { LocalAttempt, LocalProfile, LocalSession } from "./types";

class FakeGateway implements RemoteGateway {
  linked = 1;
  plan: RemotePlan = { level: "A", mode: "karaoke", journeyUnlockedDay: 0 };
  reviews: RemoteReview[] = [];
  feedback: RemoteFeedback[] = [];
  uploadResult: "uploaded" | "exists" = "uploaded";
  uploadFails = false;
  patients: unknown[] = [];
  sessionRows: SessionInsert[] = [];
  attemptRows: AttemptInsert[] = [];
  questRows: QuestProgressInsert[] = [];
  uploads: { path: string; contentType: string }[] = [];
  attemptPatches: { id: string; recording_path: string | null | undefined }[] = [];
  planPushes: unknown[] = [];

  ensurePatient = async (row: { id?: string }) => {
    this.patients.push(row);
    return row.id ?? "";
  };
  updatePatient = async (_id: string, patch: unknown) => void this.planPushes.push(patch);
  linkedTherapistCount = async () => this.linked;
  fetchPlan = async () => this.plan;
  insertSessions = async (rows: SessionInsert[]) => void this.sessionRows.push(...rows);
  updateSession = async () => undefined;
  insertAttempts = async (rows: AttemptInsert[]) => void this.attemptRows.push(...rows);
  updateAttempt = async (id: string, patch: { recording_path?: string | null }) =>
    void this.attemptPatches.push({ id, recording_path: patch.recording_path });
  insertLevelChanges = async () => undefined;
  upsertQuestProgress = async (rows: QuestProgressInsert[]) =>
    void this.questRows.push(...rows);
  uploadRecording = async (path: string, _blob: Blob, contentType: string) => {
    if (this.uploadFails) throw new Error("network");
    this.uploads.push({ path, contentType });
    return this.uploadResult;
  };
  fetchReviews = async (_patientId: string, sinceMs: number | null) => {
    this.reviewSince.push(sinceMs);
    return this.reviews;
  };
  reviewSince: (number | null)[] = [];
  fetchTherapistLevelChanges = async () => [];
  fetchFeedback = async () => this.feedback;
  setRecordingConsent = async () => undefined;
  deleteRecordings = async () => 0;
}

const profile: LocalProfile = {
  id: "me",
  alias: "Bu Rina",
  birthYear: 1955,
  level: "A",
  mode: "karaoke",
  favoriteGenres: [],
  favoriteArtists: [],
  screeningPassed: true,
  onboardedAt: 1,
  remotePatientId: "44444444-4444-4444-8444-444444444444",
  syncedPlan: null,
  recordingConsentAt: 1,
  updatedAt: 1,
};

const session = (over: Partial<LocalSession> = {}): LocalSession => ({
  id: "11111111-1111-4111-8111-111111111111",
  mode: "karaoke",
  level: "A",
  songId: "lagu-pagi",
  phraseId: null,
  mood: "good",
  startedAt: 1000,
  endedAt: 5000,
  scorePct: 80,
  latencyMs: -20,
  updatedAt: 5000,
  syncedInsertAt: null,
  syncedAt: null,
  ...over,
});

const attempt = (over: Partial<LocalAttempt> = {}): LocalAttempt => ({
  id: "22222222-2222-4222-8222-222222222222",
  sessionId: "11111111-1111-4111-8111-111111111111",
  phraseId: "a-minum",
  step: 4,
  support: "independent",
  rhythm: 2,
  intonation: null,
  clarity: 2,
  hasRecording: true,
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
let gateway: FakeGateway;
let n = 0;

async function seed() {
  await store.profile.save(profile);
  await store.sessions.create(session());
  await store.attempts.add(attempt(), {
    blob: new Blob(["x"], { type: "audio/webm" }),
    mimeType: "audio/webm",
    ext: "webm",
    durationMs: 900,
  });
}

beforeEach(() => {
  store = createDexieStore(`lantun-sync-${n++}`);
  gateway = new FakeGateway();
});

describe("runSync", () => {
  it("does nothing without a profile, an explicit link, or a linked therapist (Mode Mandiri)", async () => {
    expect((await runSync(store, gateway, "owner")).skipped).toBe("no-profile");

    await store.profile.save({ ...profile, remotePatientId: null });
    expect((await runSync(store, gateway, "owner")).skipped).toBe("not-linked");
    expect(gateway.patients).toHaveLength(0);

    await store.profile.save(profile);
    await store.sessions.create(session());
    gateway.linked = 0;
    const report = await runSync(store, gateway, "owner");
    expect(report.skipped).toBe("not-linked");
    expect(gateway.sessionRows).toHaveLength(0);
  });

  it("inserts finished sessions and attempts once, with a path that matches the storage layout", async () => {
    await seed();
    await store.sessions.create(
      session({ id: "33333333-3333-4333-8333-333333333333", endedAt: null }),
    );

    const report = await runSync(store, gateway, "owner");
    const patientId = (await store.profile.get())?.remotePatientId;

    expect(report).toMatchObject({ sessions: 1, attempts: 1, recordings: 1, errors: [] });
    expect(gateway.sessionRows[0]).toMatchObject({
      patient_id: patientId,
      latency_ms: 0,
    });
    expect(gateway.attemptRows[0]?.recording_path).toBe(
      `${patientId}/${attempt().sessionId}/${attempt().id}.webm`,
    );
    expect(gateway.uploads[0]?.contentType).toBe("audio/webm");

    const again = await runSync(store, gateway, "owner");
    expect(again).toMatchObject({ sessions: 0, attempts: 0, recordings: 0 });
    expect(gateway.sessionRows).toHaveLength(1);
    expect(gateway.attemptRows).toHaveLength(1);
  });

  it("treats an already-existing recording as uploaded and retries failed uploads later", async () => {
    await seed();
    gateway.uploadFails = true;
    expect((await runSync(store, gateway, "owner")).errors).toContain("recording");
    expect((await store.attempts.getRecording(attempt().id))?.uploadedAt).toBeNull();

    gateway.uploadFails = false;
    gateway.uploadResult = "exists";
    expect((await runSync(store, gateway, "owner")).recordings).toBe(1);
    expect((await store.attempts.getRecording(attempt().id))?.uploadedAt).not.toBeNull();
  });

  it("applies a therapist's plan change, and pushes the patient's own changes otherwise", async () => {
    await seed();
    await runSync(store, gateway, "owner");
    expect(gateway.planPushes).toHaveLength(1);

    gateway.plan = { level: "B", mode: "rhythm", journeyUnlockedDay: 0 };
    const report = await runSync(store, gateway, "owner");
    expect(report.planApplied).toBe(true);
    expect(await store.profile.get()).toMatchObject({ level: "B", mode: "rhythm" });

    await store.profile.update({ level: "C" });
    await runSync(store, gateway, "owner");
    expect(gateway.planPushes).toHaveLength(2);
  });

  it("pulls reviews into the attempt without pushing them back", async () => {
    await seed();
    await runSync(store, gateway, "owner");
    gateway.reviews = [
      { attemptId: attempt().id, clarity: 1, note: "Bagus", reviewedAt: 9000 },
    ];

    expect((await runSync(store, gateway, "owner")).reviewsApplied).toBe(1);
    const [stored] = await store.attempts.listBySession(attempt().sessionId);
    expect(stored).toMatchObject({
      therapistClarity: 1,
      therapistNote: "Bagus",
      reviewedAt: 9000,
    });
    expect(stored!.updatedAt).toBe(stored!.syncedAt);

    expect((await runSync(store, gateway, "owner")).reviewsApplied).toBe(0);
  });

  it("asks only for reviews newer than the latest one already applied", async () => {
    await seed();
    await runSync(store, gateway, "owner");
    expect(gateway.reviewSince.at(-1)).toBeNull();

    gateway.reviews = [
      { attemptId: attempt().id, clarity: 1, note: null, reviewedAt: 9000 },
    ];
    await runSync(store, gateway, "owner");
    await runSync(store, gateway, "owner");
    expect(gateway.reviewSince.at(-1)).toBe(9000);
  });

  it("shares one run between overlapping callers", async () => {
    await seed();
    const [first, second] = await Promise.all([
      runSync(store, gateway, "owner"),
      runSync(store, gateway, "owner"),
    ]);
    expect(second).toBe(first);
    expect(gateway.sessionRows).toHaveLength(1);
    expect(gateway.uploads).toHaveLength(1);
  });

  it("marks an uploaded recording so later syncs do not reload its audio", async () => {
    await seed();
    await runSync(store, gateway, "owner");
    const patientId = (await store.profile.get())?.remotePatientId;
    const [stored] = await store.attempts.listBySession(attempt().sessionId);
    expect(stored?.recordingPath).toBe(
      `${patientId}/${attempt().sessionId}/${attempt().id}.webm`,
    );

    gateway.uploadFails = true;
    expect((await runSync(store, gateway, "owner")).errors).toEqual([]);
  });

  it("keeps recordings on the device until the caregiver consents, then uploads and fixes the path", async () => {
    await store.profile.save({ ...profile, recordingConsentAt: null });
    await store.sessions.create(session());
    await store.attempts.add(attempt(), {
      blob: new Blob(["x"], { type: "audio/webm" }),
      mimeType: "audio/webm",
      ext: "webm",
      durationMs: 900,
    });

    const first = await runSync(store, gateway, "owner");
    expect(first).toMatchObject({ attempts: 1, recordings: 0 });
    expect(gateway.attemptRows[0]?.recording_path).toBeNull();
    expect(gateway.uploads).toHaveLength(0);

    await store.profile.update({ recordingConsentAt: 5000 });
    const second = await runSync(store, gateway, "owner");
    const patientId = (await store.profile.get())?.remotePatientId;
    expect(second.recordings).toBe(1);
    expect(gateway.attemptPatches.at(-1)).toEqual({
      id: attempt().id,
      recording_path: `${patientId}/${attempt().sessionId}/${attempt().id}.webm`,
    });
  });

  it("sends a finished quest once, linked to its synced session", async () => {
    await seed();
    await store.quests.save({
      questId: "a-d1-q1",
      completedAt: 4000,
      sessionId: session().id,
      attempts: 4,
      scorePct: 80,
    });

    expect((await runSync(store, gateway, "owner")).quests).toBe(1);
    expect(gateway.questRows[0]).toMatchObject({
      quest_id: "a-d1-q1",
      session_id: session().id,
      attempts: 4,
    });
    expect((await runSync(store, gateway, "owner")).quests).toBe(0);
    expect(gateway.questRows).toHaveLength(1);
  });

  it("sends the quest and day a session belongs to, and the acoustic measures of an attempt", async () => {
    await store.profile.save(profile);
    await store.sessions.create(session({ questId: "a-d1-q1", journeyDay: 1 }));
    await store.attempts.add(
      attempt({
        hasRecording: false,
        acoustic: {
          version: 1,
          speakingMs: 900,
          onsets: 2,
          expectedSyllables: 2,
          completeness: 1,
          longestPauseMs: 300,
          onsetOffsetMs: 40,
        },
      }),
    );
    await runSync(store, gateway, "owner");
    expect(gateway.sessionRows[0]).toMatchObject({ quest_id: "a-d1-q1", journey_day: 1 });
    expect(gateway.attemptRows[0]?.acoustic).toMatchObject({ onsets: 2, version: 1 });
  });

  it("receives therapist feedback once and lets a therapist open more journey days", async () => {
    await seed();
    gateway.feedback = [
      {
        id: "f1",
        body: "Bagus, lanjutkan.",
        attemptId: null,
        questId: "a-d1-q1",
        recommendedQuestIds: ["a-d2-q1"],
        createdAt: 7000,
      },
    ];
    gateway.plan = { level: "A", mode: "karaoke", journeyUnlockedDay: 3 };

    expect((await runSync(store, gateway, "owner")).feedbackReceived).toBe(1);
    expect((await runSync(store, gateway, "owner")).feedbackReceived).toBe(0);
    expect((await store.feedback.list()).map((f) => f.body)).toEqual([
      "Bagus, lanjutkan.",
    ]);
    expect((await store.profile.get())?.journeyUnlockedDay).toBe(3);

    await store.profile.update({ journeyUnlockedDay: 5 });
    await runSync(store, gateway, "owner");
    expect((await store.profile.get())?.journeyUnlockedDay).toBe(5);
  });
});
