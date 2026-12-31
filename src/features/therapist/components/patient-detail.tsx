import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";

import { requireTherapist } from "../lib/session";
import { AttemptReview } from "./attempt-review";
import { PlanForm } from "./plan-form";

export async function PatientDetail({ patientId }: { patientId: string }) {
  const t = await getTranslations("therapist");
  const format = await getFormatter();
  const ctx = await requireTherapist(`/therapist/patients/${patientId}`);
  if (ctx.status === "not-configured") return <p>{t("notConfigured")}</p>;

  const { supabase } = ctx;
  const patient = await supabase
    .from("patients")
    .select("id, alias, current_level, training_mode")
    .eq("id", patientId)
    .maybeSingle();
  if (!patient.data) notFound();

  const [weekly, attempts] = await Promise.all([
    supabase
      .from("v_patient_weekly_summary")
      .select("week_start, sessions, total_minutes, avg_score_pct")
      .eq("patient_id", patientId)
      .order("week_start", { ascending: false })
      .limit(8),
    supabase
      .from("phrase_attempts")
      .select(
        "id, phrase_id, step, support, rhythm_score, intonation_score, clarity_score, therapist_clarity_score, therapist_note, reviewed_at, created_at, recording_path",
      )
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const rows = attempts.data ?? [];
  const paths = rows.flatMap((a) => (a.recording_path ? [a.recording_path] : []));
  const signed = paths.length
    ? await supabase.storage.from("recordings").createSignedUrls(paths, 3600)
    : { data: [] };
  const urlByPath = new Map(
    (signed.data ?? []).flatMap((s) =>
      s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [],
    ),
  );

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <Link
          href="/therapist"
          className="inline-flex min-h-11 items-center text-sm font-bold underline underline-offset-4"
        >
          ← {t("back")}
        </Link>
        <h1 className="text-2xl font-extrabold">{patient.data.alias}</h1>
      </div>

      <PlanForm
        patientId={patientId}
        level={patient.data.current_level}
        mode={patient.data.training_mode}
      />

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
