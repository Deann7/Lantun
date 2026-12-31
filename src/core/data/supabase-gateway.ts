import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { LEVELS, TRAINING_MODES } from "@/core/domain";
import type { Database } from "@/types/database.types";

import type {
  AttemptInsert,
  AttemptPatch,
  LevelInsert,
  PatientInsert,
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
      const { data, error } = await client
        .from("patients")
        .select("current_level, training_mode")
        .eq("id", patientId)
        .single();
      fail(error);
      const row = planRow.parse(data);
      return { level: row.current_level, mode: row.training_mode };
    },

    async insertSessions(rows: SessionInsert[]) {
      fail(
        (
          await client
            .from("sessions")
            .upsert(rows, { onConflict: "id", ignoreDuplicates: true })
        ).error,
      );
    },

    async updateSession(id: string, patch: SessionPatch) {
      fail((await client.from("sessions").update(patch).eq("id", id)).error);
    },

    async insertAttempts(rows: AttemptInsert[]) {
      fail(
        (
          await client
            .from("phrase_attempts")
            .upsert(rows, { onConflict: "id", ignoreDuplicates: true })
        ).error,
      );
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
  };
}
