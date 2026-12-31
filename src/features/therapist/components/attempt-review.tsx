import { getFormatter, getTranslations } from "next-intl/server";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { getPhrase } from "@/content";

import { reviewAttemptAction } from "../actions";

export interface AttemptView {
  id: string;
  phrase_id: string;
  step: number;
  support: string;
  rhythm_score: number;
  intonation_score: number | null;
  clarity_score: number | null;
  therapist_clarity_score: number | null;
  therapist_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  recording_path: string | null;
  acoustic?: unknown;
}

const acousticSchema = z.object({
  onsets: z.number(),
  expectedSyllables: z.number(),
  speakingMs: z.number(),
  longestPauseMs: z.number(),
});

const dash = (v: number | null) => (v === null ? "–" : String(v));
const seconds = (ms: number) => Math.round(ms / 100) / 10;

export async function AttemptReview({
  attempt,
  patientId,
  audioUrl,
}: {
  attempt: AttemptView;
  patientId: string;
  audioUrl: string | null;
}) {
  const t = await getTranslations("therapist");
  const format = await getFormatter();
  const phrase = getPhrase(attempt.phrase_id);
  const current = attempt.therapist_clarity_score ?? attempt.clarity_score ?? 0;
  const acoustic = acousticSchema.safeParse(attempt.acoustic);

  return (
    <li className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-lg font-bold">{phrase?.text ?? attempt.phrase_id}</p>
        <p className="text-xs text-muted-foreground">
          {format.dateTime(new Date(attempt.created_at), {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </p>
      </div>
      <p className="text-sm">
        {t("step", { step: attempt.step })} ·{" "}
        {t(`support.${attempt.support as "full" | "partial" | "independent"}`)} ·{" "}
        {t("scores", {
          rhythm: dash(attempt.rhythm_score),
          intonation: dash(attempt.intonation_score),
          clarity: dash(attempt.clarity_score),
        })}
      </p>

      {acoustic.success ? (
        <p className="text-sm text-muted-foreground">
          {t("acoustic", {
            onsets: acoustic.data.onsets,
            expected: acoustic.data.expectedSyllables,
            sec: seconds(acoustic.data.speakingMs),
            pause: seconds(acoustic.data.longestPauseMs),
          })}{" "}
          {t("autoNote")}
        </p>
      ) : null}

      {audioUrl ? (
        <audio controls preload="none" src={audioUrl} className="w-full" />
      ) : (
        <p className="text-sm text-muted-foreground">{t("noRecording")}</p>
      )}

      <form action={reviewAttemptAction} className="space-y-3">
        <input type="hidden" name="attemptId" value={attempt.id} />
        <input type="hidden" name="patientId" value={patientId} />
        <fieldset className="space-y-1">
          <legend className="text-sm font-bold">{t("clarityLabel")}</legend>
          <div className="flex flex-wrap gap-3 text-sm">
            {([0, 1, 2] as const).map((score) => (
              <label key={score} className="inline-flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="clarity"
                  value={score}
                  defaultChecked={current === score}
                />
                {t(`clarity${score}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block space-y-1 text-sm font-bold">
          {t("noteLabel")}
          <textarea
            name="note"
            maxLength={1000}
            rows={2}
            defaultValue={attempt.therapist_note ?? ""}
            className="w-full rounded-xl border-2 border-input bg-card p-2 text-base font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring"
          />
        </label>
        <div className="flex items-center gap-3">
          <Button type="submit" className="h-11">
            {t("saveReview")}
          </Button>
          {attempt.reviewed_at ? (
            <span className="text-sm font-bold">{t("reviewed")}</span>
          ) : null}
        </div>
      </form>
    </li>
  );
}
