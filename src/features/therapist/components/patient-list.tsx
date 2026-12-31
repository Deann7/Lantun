import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";

import { requireTherapist } from "../lib/session";
import { RedeemForm } from "./redeem-form";

export async function PatientList() {
  const t = await getTranslations("therapist");
  const tl = await getTranslations("level");
  const format = await getFormatter();
  const ctx = await requireTherapist("/therapist");
  if (ctx.status === "not-configured") return <p>{t("notConfigured")}</p>;

  const { supabase } = ctx;
  const [patients, sessions] = await Promise.all([
    supabase
      .from("patients")
      .select("id, alias, current_level, training_mode")
      .order("alias"),
    supabase
      .from("sessions")
      .select("patient_id, started_at")
      .order("started_at", { ascending: false })
      .limit(500),
  ]);

  const lastByPatient = new Map<string, string>();
  for (const s of sessions.data ?? []) {
    if (!lastByPatient.has(s.patient_id)) lastByPatient.set(s.patient_id, s.started_at);
  }

  const modeLabel = (mode: string) =>
    mode === "rhythm"
      ? t("modeRhythm")
      : mode === "mixed"
        ? t("modeMixed")
        : t("modeKaraoke");

  return (
    <div className="space-y-6">
      <RedeemForm />
      <p className="text-sm text-muted-foreground">{t("aliasOnly")}</p>
      {(patients.data ?? []).length === 0 ? (
        <p>{t("noPatients")}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead className="bg-muted text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Alias</th>
                <th className="px-4 py-3">{t("level")}</th>
                <th className="px-4 py-3">{t("mode")}</th>
                <th className="px-4 py-3">{t("lastSession")}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(patients.data ?? []).map((p) => {
                const last = lastByPatient.get(p.id);
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold">{p.alias}</td>
                    <td className="px-4 py-3">
                      {tl(p.current_level as "A" | "B" | "C")}
                    </td>
                    <td className="px-4 py-3">{modeLabel(p.training_mode)}</td>
                    <td className="px-4 py-3">
                      {last
                        ? format.dateTime(new Date(last), { dateStyle: "medium" })
                        : t("never")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/therapist/patients/${p.id}`}
                        className="inline-flex min-h-11 items-center font-bold underline underline-offset-4"
                      >
                        {t("open")}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
