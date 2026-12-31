import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { LEVELS, TRAINING_MODES } from "@/core/domain";
import type { Database } from "@/types/database.types";

import type {
  AttemptInsert,
  AttemptPatch,
  LevelInsert,
  PatientInsert,
  QuestProgressInsert,
  RemoteFeedback,
  RemoteGateway,
  RemoteLevelChange,
  RemotePlan,
  RemoteReview,
  SessionInsert,
  SessionPatch,
  UploadResult,
} from "./sync";

const levelSchema = z.enum(LEVELS);
const scoreSchema = z.union([z.literal(0), z.literal(1), z.literal(2)]);

const planRow = z.object({
  current_level: levelSchema,
  training_mode: z.enum(TRAINING_MODES),
  journey_unlocked_day: z.number().int().min(0).optional(),
});
const feedbackRow = z.object({
  id: z.string(),
  body: z.string(),
  attempt_id: z.string().nullable(),
  quest_id: z.string().nullable(),
  recommended_quest_ids: z.array(z.string()),
  created_at: z.string(),
});
const reviewRow = z.object({
  id: z.string(),
  therapist_clarity_score: scoreSchema.nullable(),
  therapist_note: z.string().nullable(),
  reviewed_at: z.string().nullable(),
});
const levelRow = z.object({
  id: z.string(),
  from_level: levelSchema,
  to_level: levelSchema,
  reason: z.enum(["auto_up", "auto_down", "therapist"]),
  created_at: z.string(),
});

const UNIQUE_VIOLATION = "23505";
// Below the server's default 1000-row response cap, so a full page always means "maybe more".
const PAGE_SIZE = 500;

async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<T[]>,
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = await fetchPage(from, from + PAGE_SIZE - 1);
    all.push(...page);
    if (page.length < PAGE_SIZE) return all;
  }
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

/**
 * The server may not have run the newest migration yet. These codes mean "that column, table
 * or function is not there", in which case the caller falls back to the older shape instead
 * of failing the whole sync.
 */
const MISSING_SCHEMA_CODES = new Set([
  "PGRST202",
  "PGRST204",
  "PGRST205",
  "42703",
  "42P01",
  "42883",
]);

/** Copy of `row` without the given columns (used to fall back to an older table shape). */
function without<T extends object, K extends keyof T>(
  row: T,
  ...columns: K[]
): Omit<T, K> {
  const copy = { ...row };
  for (const column of columns) delete copy[column];
  return copy;
}

function isMissingSchema(error: { code?: string; message: string } | null): boolean {
  return (
    error !== null &&
    (MISSING_SCHEMA_CODES.has(error.code ?? "") ||
      /could not find the .* (column|table|function)|does not exist/i.test(error.message))
  );
}

function isAlreadyExists(error: { message: string; statusCode?: string }): boolean {
  return error.statusCode === "409" || /already exists|duplicate/i.test(error.message);
}

export function createSupabaseGateway(client: SupabaseClient<Database>): RemoteGateway {
  return {
    async ensurePatient(row: PatientInsert) {
      const { error } = await client
        .from("patients")
        .upsert(row, { onConflict: "id", ignoreDuplicates: true });
      if (error && error.code !== UNIQUE_VIOLATION) throw new Error(error.message);

      if (error) {
        const existing = await client
          .from("patients")
          .select("id")
          .eq("owner_id", row.owner_id)
          .single();
        fail(existing.error);
        return z.object({ id: z.string() }).parse(existing.data).id;
      }
      return row.id ?? "";
    },

    async updatePatient(id, patch) {
      fail((await client.from("patients").update(patch).eq("id", id)).error);
    },

    async linkedTherapistCount(patientId) {
      const { count, error } = await client
        .from("therapist_links")
        .select("therapist_id", { count: "exact", head: true })
        .eq("patient_id", patientId);
      fail(error);
      return count ?? 0;
    },

    async fetchPlan(patientId): Promise<RemotePlan> {
      let result = await client
        .from("patients")
        .select("current_level, training_mode, journey_unlocked_day")
        .eq("id", patientId)
        .single();
      if (isMissingSchema(result.error)) {
        result = (await client
          .from("patients")
          .select("current_level, training_mode")
          .eq("id", patientId)
          .single()) as unknown as typeof result;
      }
      fail(result.error);
      const row = planRow.parse(result.data);
      return {
        level: row.current_level,
        mode: row.training_mode,
        journeyUnlockedDay: row.journey_unlocked_day ?? 0,
      };
    },

    async insertSessions(rows: SessionInsert[]) {
      const options = { onConflict: "id", ignoreDuplicates: true };
      const { error } = await client.from("sessions").upsert(rows, options);
      if (!isMissingSchema(error)) return fail(error);
      const legacy = rows.map((r) => without(r, "quest_id", "journey_day"));
      fail((await client.from("sessions").upsert(legacy, options)).error);
    },

    async updateSession(id: string, patch: SessionPatch) {
      fail((await client.from("sessions").update(patch).eq("id", id)).error);
    },

    async insertAttempts(rows: AttemptInsert[]) {
      const options = { onConflict: "id", ignoreDuplicates: true };
      const { error } = await client.from("phrase_attempts").upsert(rows, options);
      if (!isMissingSchema(error)) return fail(error);
      const legacy = rows.map((r) => without(r, "acoustic"));
      fail((await client.from("phrase_attempts").upsert(legacy, options)).error);
    },

    async updateAttempt(id: string, patch: AttemptPatch) {
      fail((await client.from("phrase_attempts").update(patch).eq("id", id)).error);
    },

    async insertLevelChanges(rows: LevelInsert[]) {
      fail(
        (
          await client
            .from("level_history")
            .upsert(rows, { onConflict: "id", ignoreDuplicates: true })
        ).error,
      );
    },

    async uploadRecording(path, blob, contentType): Promise<UploadResult> {
      const { error } = await client.storage
        .from("recordings")
        .upload(path, blob, { contentType, upsert: false });
      if (!error) return "uploaded";
      if (isAlreadyExists(error as { message: string; statusCode?: string }))
        return "exists";
      throw new Error(error.message);
    },

    async fetchReviews(patientId, sinceMs): Promise<RemoteReview[]> {
      const rows = await fetchAllPages(async (from, to) => {
        let query = client
          .from("phrase_attempts")
          .select("id, therapist_clarity_score, therapist_note, reviewed_at")
          .eq("patient_id", patientId)
          .not("reviewed_at", "is", null);
        if (sinceMs !== null) {
          query = query.gte("reviewed_at", new Date(sinceMs).toISOString());
        }
        const { data, error } = await query
          .order("reviewed_at", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to);
        fail(error);
        return data ?? [];
      });
      return z
        .array(reviewRow)
        .parse(rows)
        .map((r) => ({
          attemptId: r.id,
          clarity: r.therapist_clarity_score,
          note: r.therapist_note,
          reviewedAt: r.reviewed_at ? Date.parse(r.reviewed_at) : null,
        }));
    },

    async fetchTherapistLevelChanges(patientId): Promise<RemoteLevelChange[]> {
      const rows = await fetchAllPages(async (from, to) => {
        const { data, error } = await client
          .from("level_history")
          .select("id, from_level, to_level, reason, created_at")
          .eq("patient_id", patientId)
          .eq("reason", "therapist")
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to);
        fail(error);
        return data ?? [];
      });
      return z
        .array(levelRow)
        .parse(rows)
        .map((r) => ({
          id: r.id,
          fromLevel: r.from_level,
          toLevel: r.to_level,
          reason: r.reason,
          createdAt: Date.parse(r.created_at),
        }));
    },

    async upsertQuestProgress(rows: QuestProgressInsert[]) {
      const { error } = await client
        .from("quest_progress")
        .upsert(rows, { onConflict: "patient_id,quest_id" });
      if (isMissingSchema(error)) return;
      fail(error);
    },

    async fetchFeedback(patientId): Promise<RemoteFeedback[]> {
      const { data, error } = await client
        .from("therapist_feedback")
        .select("id, body, attempt_id, quest_id, recommended_quest_ids, created_at")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (isMissingSchema(error)) return [];
      fail(error);
      return z
        .array(feedbackRow)
        .parse(data ?? [])
        .map((r) => ({
          id: r.id,
          body: r.body,
          attemptId: r.attempt_id,
          questId: r.quest_id,
          recommendedQuestIds: r.recommended_quest_ids,
          createdAt: Date.parse(r.created_at),
        }));
    },

    async setRecordingConsent(patientId, granted) {
      const { error } = await client.rpc("set_recording_consent", {
        pid: patientId,
        granted,
      });
      if (isMissingSchema(error)) return;
      fail(error);
    },

    async deleteRecordings(patientId) {
      const { data, error } = await client
        .from("phrase_attempts")
        .select("recording_path")
        .eq("patient_id", patientId)
        .not("recording_path", "is", null);
      fail(error);
      const paths = (data ?? []).flatMap((r) =>
        r.recording_path ? [r.recording_path] : [],
      );
      for (let i = 0; i < paths.length; i += 100) {
        const removed = await client.storage
          .from("recordings")
          .remove(paths.slice(i, i + 100));
        fail(removed.error);
      }
      if (paths.length > 0) {
        fail(
          (
            await client
              .from("phrase_attempts")
              .update({ recording_path: null })
              .eq("patient_id", patientId)
          ).error,
        );
      }
      return paths.length;
    },
  };
}
