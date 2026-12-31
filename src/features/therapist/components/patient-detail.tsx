import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { type Level, LEVELS } from "@/core/domain";

import { requireTherapist } from "../lib/session";
import { AttemptReview, type AttemptView } from "./attempt-review";
import { FeedbackPanel } from "./feedback-panel";
import { JourneyOverview } from "./journey-overview";
import { PlanForm } from "./plan-form";
import { buildCompareGroups, RecordingCompare } from "./recording-compare";

type Client = Extract<
  Awaited<ReturnType<typeof requireTherapist>>,
  { status: "ok" }
>["supabase"];

const ATTEMPT_COLUMNS =
  "id, phrase_id, step, support, rhythm_score, intonation_score, clarity_score, therapist_clarity_score, therapist_note, reviewed_at, created_at, recording_path";

/** Older databases have no journey column yet; the page must keep working there. */
async function loadPatient(supabase: Client, patientId: string) {
  const full = await supabase
    .from("patients")
    .select("id, alias, current_level, training_mode, journey_unlocked_day")
    .eq("id", patientId)
    .maybeSingle();
  if (!full.error) return full.data;
  const legacy = await supabase
    .from("patients")
    .select("id, alias, current_level, training_mode")
    .eq("id", patientId)
    .maybeSingle();
  return legacy.data ? { ...legacy.data, journey_unlocked_day: 0 } : null;
}

async function loadAttempts(supabase: Client, patientId: string): Promise<AttemptView[]> {
  const full = await supabase
    .from("phrase_attempts")
    .select(`${ATTEMPT_COLUMNS}, acoustic`)
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false })
    .limit(60);
  if (!full.error) return full.data;
  const legacy = await supabase
    .from("phrase_attempts")
    .select(ATTEMPT_COLUMNS)
    .eq("patient_id", patientId)
    .order("created_at", { ascending: false })
    .limit(60);
  return legacy.data ?? [];
}

export async function PatientDetail({ patientId }: { patientId: string }) {
  const t = await getTranslations("therapist");
  const format = await getFormatter();
  const ctx = await requireTherapist(`/therapist/patients/${patientId}`);
  if (ctx.status === "not-configured") return <p>{t("notConfigured")}</p>;

  const { supabase } = ctx;
  const patient = await loadPatient(supabase, patientId);
  if (!patient) notFound();
  const level: Level = (LEVELS as readonly string[]).includes(patient.current_level)
    ? (patient.current_level as Level)
    : "A";

  const [weekly, rows, progress, feedback] = await Promise.all([
    supabase
      .from("v_patient_weekly_summary")
      .select("week_start, sessions, total_minutes, avg_score_pct")
      .eq("patient_id", patientId)
      .order("week_start", { ascending: false })
      .limit(8),
    loadAttempts(supabase, patientId),
    supabase
      .from("quest_progress")
      .select("quest_id, completed_at, attempts, score_pct")
      .eq("patient_id", patientId),
    supabase
      .from("therapist_feedback")
      .select("id, body, recommended_quest_ids, created_at")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const migrated = !progress.error && !feedback.error;

  const paths = rows.flatMap((a) => (a.recording_path ? [a.recording_path] : []));
  const signed = paths.length
    ? await supabase.storage.from("recordings").createSignedUrls(paths, 3600)
    : { data: [] };
  const urlByPath = new Map(
    (signed.data ?? []).flatMap((s) =>
      s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [],
    ),
  );
  const compareGroups = buildCompareGroups(rows, (path) => urlByPath.get(path) ?? null);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <Link
          href="/therapist"
          className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4"
        >
          ← {t("back")}
        </Link>
        <h1 className="text-2xl font-extrabold">{patient.alias}</h1>
      </div>

      <PlanForm
        patientId={patientId}
        level={patient.current_level}
        mode={patient.training_mode}
      />

      {migrated ? (
        <>
          <JourneyOverview
            patientId={patientId}
            level={level}
            rows={progress.data ?? []}
            unlockedDay={patient.journey_unlocked_day}
          />
          <FeedbackPanel
            patientId={patientId}
            level={level}
            history={feedback.data ?? []}
          />
        </>
      ) : (
        <p role="note" className="rounded-2xl bg-muted p-4 text-sm">
          {t("migrationNeeded")}
        </p>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("weekly")}</h2>
        {(weekly.data ?? []).length === 0 ? (
          <p className="text-muted-foreground">{t("noWeekly")}</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="bg-muted text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">{t("week")}</th>
                  <th className="px-4 py-3">{t("sessions")}</th>
                  <th className="px-4 py-3">{t("minutes")}</th>
                  <th className="px-4 py-3">{t("avg")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(weekly.data ?? []).map((w) => (
                  <tr key={w.week_start}>
                    <td className="px-4 py-3">
                      {w.week_start
                        ? format.dateTime(new Date(w.week_start), { dateStyle: "medium" })
                        : "–"}
                    </td>
                    <td className="px-4 py-3">{w.sessions ?? "–"}</td>
                    <td className="px-4 py-3">{w.total_minutes ?? "–"}</td>
                    <td className="px-4 py-3">
                      {w.avg_score_pct === null ? "–" : `${w.avg_score_pct}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <RecordingCompare groups={compareGroups} />

      <section className="space-y-3">
        <h2 className="text-lg font-bold">{t("review")}</h2>
        {rows.length === 0 ? (
          <p className="text-muted-foreground">{t("noAttempts")}</p>
        ) : (
          <ul className="space-y-4">
            {rows.map((a) => (
              <AttemptReview
                key={a.id}
                attempt={a}
                patientId={patientId}
                audioUrl={
                  a.recording_path ? (urlByPath.get(a.recording_path) ?? null) : null
                }
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
