import { getFormatter, getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { getJourney } from "@/content";
import type { Level } from "@/core/domain";

import { addFeedbackAction } from "../actions";

export interface FeedbackView {
  id: string;
  body: string;
  recommended_quest_ids: string[];
  created_at: string;
}

/** Writes feedback for the patient (with optional extra exercises) and lists what was sent. */
export async function FeedbackPanel({
  patientId,
  level,
  history,
}: {
  patientId: string;
  level: Level;
  history: readonly FeedbackView[];
}) {
  const t = await getTranslations("therapist");
  const format = await getFormatter();
  const days = getJourney(level);
  const titleById = new Map(
    days.flatMap((d) => d.quests.map((q) => [q.id, q.title] as const)),
  );

  return (
    <section className="space-y-4" aria-labelledby="feedback-title">
      <h2 id="feedback-title" className="text-lg font-bold">
        {t("feedbackTitle")}
      </h2>

      <form
        action={addFeedbackAction}
        className="space-y-3 rounded-2xl border border-border bg-card p-4"
      >
        <input type="hidden" name="patientId" value={patientId} />
        <label className="block space-y-1 text-sm font-bold">
          {t("feedbackLabel")}
          <textarea
            name="body"
            required
            maxLength={1000}
            rows={3}
            className="w-full rounded-xl border-2 border-input bg-card p-2 text-base font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring"
          />
          <span className="block text-xs font-normal text-muted-foreground">
            {t("feedbackHint")}
          </span>
        </label>

        <details className="rounded-xl bg-muted p-3">
          <summary className="min-h-11 cursor-pointer py-2 font-bold">
            {t("feedbackRecommend")}
          </summary>
          <div className="mt-2 space-y-3">
            {days.map((day) => (
              <fieldset key={day.day} className="space-y-1">
                <legend className="text-sm font-bold">
                  {t("dayLabel", { day: day.day })} · {day.title}
                </legend>
                {day.quests.map((q) => (
                  <label key={q.id} className="flex min-h-11 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="recommended"
                      value={q.id}
                      className="size-5"
                    />
                    {q.title}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        </details>

        <Button type="submit" className="h-11">
          {t("feedbackSend")}
        </Button>
      </form>

      <div className="space-y-2">
        <h3 className="font-bold">{t("feedbackHistory")}</h3>
        {history.length === 0 ? (
          <p className="text-muted-foreground">{t("feedbackEmpty")}</p>
        ) : (
          <ul className="space-y-2">
            {history.map((f) => (
              <li
                key={f.id}
                className="rounded-2xl border border-border bg-card p-3 text-sm"
              >
                <p className="text-xs text-muted-foreground">
                  {format.dateTime(new Date(f.created_at), {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
                <p className="mt-1 whitespace-pre-line">{f.body}</p>
                {f.recommended_quest_ids.length > 0 ? (
                  <p className="mt-1 text-muted-foreground">
                    {f.recommended_quest_ids
                      .map((id) => titleById.get(id) ?? id)
                      .join(" · ")}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
