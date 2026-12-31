"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";

import { getQuest } from "@/content";
import { useStoreQuery } from "@/core/data";
import { questHref } from "@/core/domain";

/** The latest messages from the patient's therapist, with any extra exercises they suggested. */
export function FeedbackCard() {
  const t = useTranslations("journey");
  const format = useFormatter();
  const query = useStoreQuery((s) => s.feedback.list());
  const latest = (query.data ?? []).slice(0, 2);
  if (latest.length === 0) return null;

  return (
    <section
      aria-labelledby="feedback-heading"
      className="animate-rise space-y-3 rounded-[2rem] border-2 border-border bg-card p-5"
    >
      <h2 id="feedback-heading" className="text-xl font-extrabold">
        {t("feedbackTitle")}
      </h2>
      <ul className="space-y-3">
        {latest.map((item) => {
          const quests = item.recommendedQuestIds.flatMap((id) => {
            const quest = getQuest(id);
            return quest ? [quest] : [];
          });
          return (
            <li key={item.id} className="space-y-2 rounded-2xl bg-muted p-4">
              <p className="text-sm text-muted-foreground">
                {format.dateTime(new Date(item.createdAt), { dateStyle: "medium" })}
              </p>
              <p className="text-lg whitespace-pre-line">{item.body}</p>
              {quests.length > 0 ? (
                <div className="space-y-1">
                  <p className="font-bold">{t("feedbackSuggested")}</p>
                  <ul className="space-y-1">
                    {quests.map((q) => (
                      <li key={q.id}>
                        <Link
                          href={questHref(q)}
                          className="inline-flex min-h-11 items-center text-base font-bold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
                        >
                          {q.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
