import { getFormatter, getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { getJourney } from "@/content";
import { dayStates, type Level, type QuestProgress } from "@/core/domain";

import { setJourneyUnlockAction } from "../actions";

export interface QuestProgressView {
  quest_id: string;
  completed_at: string;
  attempts: number;
  score_pct: number | null;
}

/** Per-day progress of the patient's journey, plus the therapist's control to open more days. */
export async function JourneyOverview({
  patientId,
  level,
  rows,
  unlockedDay,
}: {
  patientId: string;
  level: Level;
  rows: readonly QuestProgressView[];
  unlockedDay: number;
}) {
  const t = await getTranslations("therapist");
  const format = await getFormatter();
  const days = getJourney(level);
  const byId = new Map(rows.map((r) => [r.quest_id, r]));
  const progress = new Map<string, QuestProgress>(
    rows.map((r) => [
      r.quest_id,
      {
        questId: r.quest_id,
        completedAt: Date.parse(r.completed_at),
        sessionId: "",
        attempts: r.attempts,
        scorePct: r.score_pct,
      },
    ]),
  );
  const states = new Map(dayStates(days, progress, unlockedDay).map((s) => [s.day, s]));

  return (
    <section className="space-y-4" aria-labelledby="journey-title">
      <h2 id="journey-title" className="text-lg font-bold">
        {t("journeyTitle")}
      </h2>
      {rows.length === 0 ? (
        <p className="text-muted-foreground">{t("journeyNone")}</p>
      ) : null}

      <ul className="space-y-3">
        {days.map((day) => {
          const state = states.get(day.day);
          return (
            <li key={day.day} className="rounded-2xl border border-border bg-card p-4">
              <p className="font-bold">
                {t("dayLabel", { day: day.day })} · {day.title}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {t("dayProgress", { done: state?.done ?? 0, total: state?.total ?? 0 })}
                </span>
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {day.quests.map((q) => {
                  const done = byId.get(q.id);
                  return (
                    <li key={q.id}>
                      <span className="font-semibold">{q.title}</span>
                      {" · "}
                      {done
                        ? t("questDoneOn", {
                            date: format.dateTime(new Date(done.completed_at), {
                              dateStyle: "medium",
                            }),
                            attempts: done.attempts,
                            score:
                              done.score_pct === null
                                ? t("questNoScore")
                                : t("questScore", { pct: Math.round(done.score_pct) }),
                          })
                        : t("questNotDone")}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>

      <form
        action={setJourneyUnlockAction}
        className="space-y-2 rounded-2xl bg-muted p-4"
      >
        <input type="hidden" name="patientId" value={patientId} />
        <p className="font-bold">{t("unlockTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("unlockHint")}</p>
        {unlockedDay > 0 ? (
          <p className="text-sm">{t("unlockCurrent", { day: unlockedDay })}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm font-bold">
            {t("unlockLabel")}
            <input
              type="number"
              name="day"
              min={0}
              max={days.length}
              defaultValue={unlockedDay}
              className="h-11 w-20 rounded-xl border-2 border-input bg-card px-2 text-base font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring"
            />
          </label>
          <Button type="submit" className="h-11">
            {t("unlockSave")}
          </Button>
        </div>
      </form>
    </section>
  );
}
