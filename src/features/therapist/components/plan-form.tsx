import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { LEVELS, TRAINING_MODES } from "@/core/domain";

import { setPlanAction } from "../actions";

const selectClass =
  "h-11 w-full rounded-xl border-2 border-input bg-card px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring";

export async function PlanForm({
  patientId,
  level,
  mode,
}: {
  patientId: string;
  level: string;
  mode: string;
}) {
  const t = await getTranslations("therapist");
  const tl = await getTranslations("level");
  const modeLabel = {
    karaoke: t("modeKaraoke"),
    rhythm: t("modeRhythm"),
    mixed: t("modeMixed"),
  };

  return (
    <form
      action={setPlanAction}
      className="space-y-3 rounded-2xl border border-border bg-card p-4"
    >
      <h2 className="text-lg font-bold">{t("plan")}</h2>
      <input type="hidden" name="patientId" value={patientId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-bold">
          {t("planLevel")}
          <select name="level" defaultValue={level} className={selectClass}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {tl(l)}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm font-bold">
          {t("planMode")}
          <select name="mode" defaultValue={mode} className={selectClass}>
            {TRAINING_MODES.map((m) => (
              <option key={m} value={m}>
                {modeLabel[m]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Button type="submit" className="h-11">
        {t("savePlan")}
      </Button>
    </form>
  );
}
