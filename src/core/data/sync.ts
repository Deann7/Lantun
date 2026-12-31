import type { Level, TrainingMode } from "@/core/domain";
import type { Json, TablesInsert } from "@/types/database.types";

import type { LantunStore } from "./repositories";
import type { LocalAttempt, LocalFeedback, LocalProfile, LocalSession } from "./types";

export type SessionInsert = TablesInsert<"sessions">;
export type AttemptInsert = TablesInsert<"phrase_attempts">;
export type LevelInsert = TablesInsert<"level_history">;
export type PatientInsert = TablesInsert<"patients">;
export type QuestProgressInsert = TablesInsert<"quest_progress">;

export type SessionPatch = Pick<
  SessionInsert,
  | "mode"
  | "level"
  | "song_id"
  | "phrase_id"
  | "mood"
  | "ended_at"
  | "score_pct"
  | "latency_ms"
>;
export type AttemptPatch = Pick<
  AttemptInsert,
  | "phrase_id"
  | "step"
  | "support"
  | "rhythm_score"
  | "intonation_score"
  | "clarity_score"
  | "recording_path"
>;

export interface RemotePlan {
  level: Level;
  mode: TrainingMode;
  /** Highest journey day a therapist opened; 0 when none (or the server has no such column yet). */
  journeyUnlockedDay: number;
}

export interface RemoteReview {
  attemptId: string;
  clarity: 0 | 1 | 2 | null;
  note: string | null;
  reviewedAt: number | null;
}

export type RemoteFeedback = LocalFeedback;

export interface RemoteLevelChange {
  id: string;
  fromLevel: Level;
  toLevel: Level;
  reason: "auto_up" | "auto_down" | "therapist";
  createdAt: number;
}

export type UploadResult = "uploaded" | "exists";

/** Everything the sync needs from the server, so it can be faked in tests. */
export interface RemoteGateway {
  /**
   * Creates the patient row if it does not exist (ON CONFLICT DO NOTHING). Returns the id in
   * use: an existing row of the same owner wins, so re-linking after clearing local data works.
   */
  ensurePatient(row: PatientInsert): Promise<string>;
  updatePatient(id: string, patch: Partial<PatientInsert>): Promise<void>;
  linkedTherapistCount(patientId: string): Promise<number>;
  fetchPlan(patientId: string): Promise<RemotePlan>;
  /** ON CONFLICT DO NOTHING: never overwrites an existing row. */
  insertSessions(rows: SessionInsert[]): Promise<void>;
  updateSession(id: string, patch: SessionPatch): Promise<void>;
  insertAttempts(rows: AttemptInsert[]): Promise<void>;
  updateAttempt(id: string, patch: AttemptPatch): Promise<void>;
  insertLevelChanges(rows: LevelInsert[]): Promise<void>;
  /** A finished quest replaces the earlier completion of the same quest. */
  upsertQuestProgress(rows: QuestProgressInsert[]): Promise<void>;
  uploadRecording(path: string, blob: Blob, contentType: string): Promise<UploadResult>;
  /** Reviews made at or after `sinceMs` (all of them when null). */
  fetchReviews(patientId: string, sinceMs: number | null): Promise<RemoteReview[]>;
  fetchTherapistLevelChanges(patientId: string): Promise<RemoteLevelChange[]>;
  fetchFeedback(patientId: string): Promise<RemoteFeedback[]>;
  /** Records or withdraws consent to keep recordings on the server. */
  setRecordingConsent(patientId: string, granted: boolean): Promise<void>;
  /** Removes every stored recording of the patient from the server; returns how many. */
  deleteRecordings(patientId: string): Promise<number>;
}

export interface SyncReport {
  skipped: "not-linked" | "no-profile" | null;
  sessions: number;
  attempts: number;
  recordings: number;
  quests: number;
  reviewsApplied: number;
  feedbackReceived: number;
  planApplied: boolean;
  errors: string[];
}

const iso = (ms: number) => new Date(ms).toISOString();

export function toSessionInsert(s: LocalSession, patientId: string): SessionInsert {
  return {
    id: s.id,
    patient_id: patientId,
    mode: s.mode,
    level: s.level,
    song_id: s.songId,
    phrase_id: s.phraseId,
    quest_id: s.questId ?? null,
    journey_day: s.journeyDay ?? null,
    mood: s.mood,
    started_at: iso(s.startedAt),
    ended_at: s.endedAt === null ? null : iso(s.endedAt),
    score_pct: s.scorePct,
    latency_ms: Math.max(0, Math.round(s.latencyMs)),
  };
}

export function toSessionPatch(s: LocalSession): SessionPatch {
  return {
    mode: s.mode,
    level: s.level,
    song_id: s.songId,
    phrase_id: s.phraseId,
    mood: s.mood,
    ended_at: s.endedAt === null ? null : iso(s.endedAt),
    score_pct: s.scorePct,
    latency_ms: Math.max(0, Math.round(s.latencyMs)),
  };
}

export function recordingPathFor(
  patientId: string,
  attempt: Pick<LocalAttempt, "id" | "sessionId">,
  ext: string,
): string {
  return `${patientId}/${attempt.sessionId}/${attempt.id}.${ext}`;
}

export function toAttemptInsert(
  a: LocalAttempt,
  patientId: string,
  recordingPath: string | null,
): AttemptInsert {
  return {
    id: a.id,
    session_id: a.sessionId,
    patient_id: patientId,
    phrase_id: a.phraseId,
    step: a.step,
    support: a.support,
    rhythm_score: a.rhythm,
    intonation_score: a.intonation,
    clarity_score: a.clarity,
    recording_path: recordingPath,
    acoustic: a.acoustic ? ({ ...a.acoustic } satisfies Json) : null,
  };
}

export function toAttemptPatch(
  a: LocalAttempt,
  recordingPath: string | null,
): AttemptPatch {
  return {
    phrase_id: a.phraseId,
    step: a.step,
    support: a.support,
    rhythm_score: a.rhythm,
    intonation_score: a.intonation,
    clarity_score: a.clarity,
    recording_path: recordingPath,
  };
}

async function step(
  errors: string[],
  name: string,
  fn: () => Promise<void>,
): Promise<void> {
  try {
    await fn();
  } catch {
    errors.push(name);
  }
}

const INSERT_BATCH_SIZE = 100;

async function inBatches<T>(
  rows: readonly T[],
  send: (batch: T[]) => Promise<void>,
): Promise<void> {
  for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
    await send(rows.slice(i, i + INSERT_BATCH_SIZE));
  }
}

const inFlight = new WeakMap<LantunStore, Promise<SyncReport>>();

/**
 * Pushes local data to the server and pulls therapist changes. Mode Mandiri (no linked
 * therapist) is a no-op. Inserts never overwrite; later edits use updates without key columns.
 * Calls made while a sync of the same store is running share that run instead of racing it.
 */
export function runSync(
  store: LantunStore,
  gateway: RemoteGateway,
  ownerId: string,
  now: () => number = Date.now,
): Promise<SyncReport> {
  const running = inFlight.get(store);
  if (running) return running;
  const run = runSyncOnce(store, gateway, ownerId, now).finally(() => {
    inFlight.delete(store);
  });
  inFlight.set(store, run);
  return run;
}

async function runSyncOnce(
  store: LantunStore,
  gateway: RemoteGateway,
  ownerId: string,
  now: () => number,
): Promise<SyncReport> {
  const report: SyncReport = {
    skipped: null,
    sessions: 0,
    attempts: 0,
    recordings: 0,
    quests: 0,
    reviewsApplied: 0,
    feedbackReceived: 0,
    planApplied: false,
    errors: [],
  };

  const stored = await store.profile.get();
  if (!stored) return { ...report, skipped: "no-profile" };
  if (!stored.remotePatientId) return { ...report, skipped: "not-linked" };
  // Recordings leave the device only after the caregiver agreed to it.
  const consented = stored.recordingConsentAt != null;
  const pathFor = (
    patientId: string,
    a: Pick<LocalAttempt, "id" | "sessionId">,
    rec: { ext: string } | undefined,
  ) => (consented && rec ? recordingPathFor(patientId, a, rec.ext) : null);

  const mark = () => {
    const t = now();
    return { syncedAt: t, updatedAt: t };
  };

  let patientId: string;
  try {
    patientId = await gateway.ensurePatient(
      toPatientInsert(stored, stored.remotePatientId, ownerId),
    );
    if (patientId !== stored.remotePatientId) {
      await store.profile.update({ remotePatientId: patientId });
    }
    if ((await gateway.linkedTherapistCount(patientId)) === 0) {
      return { ...report, skipped: "not-linked" };
    }
  } catch {
    return { ...report, errors: ["patient"] };
  }

  await step(report.errors, "plan", async () => {
    report.planApplied = await syncPlan(store, gateway, stored, patientId);
  });

  await step(report.errors, "sessions", async () => {
    const sessions = await store.sessions.list();
    const fresh = sessions.filter((s) => s.syncedInsertAt === null && s.endedAt !== null);
    if (fresh.length > 0) {
      await inBatches(
        fresh.map((s) => toSessionInsert(s, patientId)),
        (batch) => gateway.insertSessions(batch),
      );
      for (const s of fresh) {
        await store.sessions.update(s.id, { syncedInsertAt: now(), ...mark() });
      }
      report.sessions += fresh.length;
    }
    const edited = sessions.filter(
      (s) => s.syncedInsertAt !== null && s.syncedAt !== null && s.updatedAt > s.syncedAt,
    );
    for (const s of edited) {
      await gateway.updateSession(s.id, toSessionPatch(s));
      await store.sessions.update(s.id, mark());
    }
  });

  await step(report.errors, "attempts", async () => {
    const sessionsSynced = new Set(
      (await store.sessions.list())
        .filter((s) => s.syncedInsertAt !== null)
        .map((s) => s.id),
    );
    const attempts = (await store.attempts.listAll()).filter((a) =>
      sessionsSynced.has(a.sessionId),
    );

    const fresh = attempts.filter((a) => a.syncedInsertAt === null);
    const rows: AttemptInsert[] = [];
    for (const a of fresh) {
      const rec = a.hasRecording ? await store.attempts.getRecording(a.id) : undefined;
      rows.push(toAttemptInsert(a, patientId, pathFor(patientId, a, rec)));
    }
    if (rows.length > 0) {
      await inBatches(rows, (batch) => gateway.insertAttempts(batch));
      for (const a of fresh) {
        await store.attempts.update(a.id, { syncedInsertAt: now(), ...mark() });
      }
      report.attempts += rows.length;
    }

    const edited = attempts.filter(
      (a) => a.syncedInsertAt !== null && a.syncedAt !== null && a.updatedAt > a.syncedAt,
    );
    for (const a of edited) {
      const rec = a.hasRecording ? await store.attempts.getRecording(a.id) : undefined;
      await gateway.updateAttempt(a.id, toAttemptPatch(a, pathFor(patientId, a, rec)));
      await store.attempts.update(a.id, mark());
    }

    // recordingPath is set once a recording is safely on the server, so settled attempts
    // are skipped without loading their audio.
    const toUpload = consented
      ? (await store.attempts.listAll()).filter(
          (x) => x.syncedInsertAt !== null && x.hasRecording && x.recordingPath === null,
        )
      : [];
    for (const a of toUpload) {
      const rec = await store.attempts.getRecording(a.id);
      if (!rec) continue;
      const path = recordingPathFor(patientId, a, rec.ext);
      try {
        if (rec.uploadedAt === null) {
          await gateway.uploadRecording(path, rec.blob, rec.mimeType);
          await store.attempts.markRecordingUploaded(a.id, now());
          report.recordings += 1;
        }
        // The row may have been inserted before consent, without a path.
        await gateway.updateAttempt(a.id, toAttemptPatch(a, path));
        await store.attempts.update(a.id, { recordingPath: path, ...mark() });
      } catch {
        report.errors.push("recording");
      }
    }
  });

  await step(report.errors, "quests", async () => {
    const syncedSessions = new Set(
      (await store.sessions.list())
        .filter((s) => s.syncedInsertAt !== null)
        .map((s) => s.id),
    );
    const pending = (await store.quests.list()).filter((q) => q.syncedAt == null);
    if (pending.length === 0) return;
    await inBatches(
      pending.map<QuestProgressInsert>((q) => ({
        patient_id: patientId,
        quest_id: q.questId,
        session_id: syncedSessions.has(q.sessionId) ? q.sessionId : null,
        completed_at: iso(q.completedAt),
        attempts: q.attempts,
        score_pct: q.scorePct,
      })),
      (batch) => gateway.upsertQuestProgress(batch),
    );
    for (const q of pending) await store.quests.save({ ...q, syncedAt: now() });
    report.quests += pending.length;
  });

  await step(report.errors, "levels", async () => {
    const pending = (await store.levelHistory.list()).filter(
      (c) => c.syncedAt === null && c.reason !== "therapist",
    );
    if (pending.length === 0) return;
    await inBatches(
      pending.map((c) => ({
        id: c.id,
        patient_id: patientId,
        from_level: c.fromLevel,
        to_level: c.toLevel,
        reason: c.reason,
      })),
      (batch) => gateway.insertLevelChanges(batch),
    );
    for (const c of pending) await store.levelHistory.update(c.id, { syncedAt: now() });
  });

  await step(report.errors, "reviews", async () => {
    const local = new Map((await store.attempts.listAll()).map((a) => [a.id, a]));
    const since = [...local.values()].reduce(
      (max, a) => Math.max(max, a.reviewedAt ?? 0),
      0,
    );
    const reviews = await gateway.fetchReviews(patientId, since > 0 ? since : null);
    for (const r of reviews) {
      const a = local.get(r.attemptId);
      if (!a || r.reviewedAt === null || a.reviewedAt === r.reviewedAt) continue;
      await store.attempts.update(a.id, {
        therapistClarity: r.clarity,
        therapistNote: r.note,
        reviewedAt: r.reviewedAt,
        ...mark(),
      });
      report.reviewsApplied += 1;
    }

    const known = new Set((await store.levelHistory.list()).map((c) => c.id));
    for (const c of await gateway.fetchTherapistLevelChanges(patientId)) {
      if (known.has(c.id)) continue;
      await store.levelHistory.add({
        id: c.id,
        fromLevel: c.fromLevel,
        toLevel: c.toLevel,
        reason: c.reason,
        createdAt: c.createdAt,
        syncedAt: now(),
      });
    }
  });

  await step(report.errors, "feedback", async () => {
    const known = new Set((await store.feedback.list()).map((f) => f.id));
    const fresh = (await gateway.fetchFeedback(patientId)).filter(
      (f) => !known.has(f.id),
    );
    if (fresh.length === 0) return;
    await store.feedback.addMany(fresh);
    report.feedbackReceived += fresh.length;
  });

  return report;
}

/**
 * Creates (or finds) the server-side patient row. Only called after the caregiver
 * explicitly chose to link a therapist, so nothing is sent in Mode Mandiri.
 */
export async function linkPatient(
  store: LantunStore,
  gateway: RemoteGateway,
  ownerId: string,
): Promise<string> {
  const stored = await store.profile.get();
  if (!stored) throw new Error("no-profile");
  const id = await gateway.ensurePatient(
    toPatientInsert(stored, stored.remotePatientId ?? crypto.randomUUID(), ownerId),
  );
  if (id !== stored.remotePatientId) await store.profile.update({ remotePatientId: id });
  return id;
}

function toPatientInsert(
  profile: LocalProfile,
  patientId: string,
  ownerId: string,
): PatientInsert {
  return {
    id: patientId,
    owner_id: ownerId,
    alias: profile.alias,
    birth_year: profile.birthYear,
    current_level: profile.level,
    training_mode: profile.mode,
    favorite_genres: profile.favoriteGenres,
    favorite_artists: profile.favoriteArtists,
  };
}

/** Remote plan changes (set by a therapist) win; otherwise local changes are pushed. */
async function syncPlan(
  store: LantunStore,
  gateway: RemoteGateway,
  profile: LocalProfile,
  patientId: string,
): Promise<boolean> {
  const remote = await gateway.fetchPlan(patientId);
  // A therapist can only open more days; the caregiver's own openings are kept.
  if (remote.journeyUnlockedDay > (profile.journeyUnlockedDay ?? 0)) {
    await store.profile.update({ journeyUnlockedDay: remote.journeyUnlockedDay });
  }
  const last = profile.syncedPlan;
  const remoteChanged =
    last !== null && (remote.level !== last.level || remote.mode !== last.mode);

  if (remoteChanged) {
    await store.profile.update({
      level: remote.level,
      mode: remote.mode,
      syncedPlan: { level: remote.level, mode: remote.mode },
    });
    return true;
  }
  const local = { level: profile.level, mode: profile.mode };
  if (last === null || local.level !== last.level || local.mode !== last.mode) {
    await gateway.updatePatient(patientId, {
      current_level: local.level,
      training_mode: local.mode,
    });
    await store.profile.update({ syncedPlan: local });
  }
  return false;
}
