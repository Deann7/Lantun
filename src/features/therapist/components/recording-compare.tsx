import { getFormatter, getTranslations } from "next-intl/server";

import { getPhrase, KIKI_VOICE } from "@/content";

export interface CompareAttempt {
  id: string;
  phrase_id: string;
  created_at: string;
  recording_path: string | null;
}

export interface CompareGroup {
  phraseId: string;
  first: { id: string; createdAt: string; url: string };
  latest: { id: string; createdAt: string; url: string };
}

/** Phrases that have at least two recordings from different attempts, earliest versus latest. */
export function buildCompareGroups(
  attempts: readonly CompareAttempt[],
  urlFor: (path: string) => string | null,
): CompareGroup[] {
  const byPhrase = new Map<string, { id: string; createdAt: string; url: string }[]>();
  for (const a of attempts) {
    const url = a.recording_path ? urlFor(a.recording_path) : null;
    if (!url) continue;
    const list = byPhrase.get(a.phrase_id) ?? [];
    list.push({ id: a.id, createdAt: a.created_at, url });
    byPhrase.set(a.phrase_id, list);
  }

  const groups: CompareGroup[] = [];
  for (const [phraseId, list] of byPhrase) {
    if (list.length < 2) continue;
    const sorted = [...list].sort(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
    );
    const first = sorted[0];
    const latest = sorted[sorted.length - 1];
    if (first && latest) groups.push({ phraseId, first, latest });
  }
  return groups;
}

export async function RecordingCompare({ groups }: { groups: readonly CompareGroup[] }) {
  const t = await getTranslations("therapist");
  const format = await getFormatter();
  const when = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: "medium", timeStyle: "short" });

  return (
    <section className="space-y-3" aria-labelledby="compare-title">
      <div>
        <h2 id="compare-title" className="text-lg font-bold">
          {t("compareTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("compareHint")}</p>
      </div>
      {groups.length === 0 ? (
        <p className="text-muted-foreground">{t("compareNone")}</p>
      ) : (
        <ul className="space-y-3">
          {groups.map((g) => {
            const phrase = getPhrase(g.phraseId);
            const clip = phrase ? KIKI_VOICE.clips[phrase.text] : undefined;
            return (
              <li
                key={g.phraseId}
                className="space-y-2 rounded-2xl border border-border bg-card p-4"
              >
                <p className="text-lg font-bold">{phrase?.text ?? g.phraseId}</p>
                {clip ? (
                  <div>
                    <p className="text-sm font-bold">{t("referenceAudio")}</p>
                    <audio
                      controls
                      preload="none"
                      src={`${KIKI_VOICE.baseUrl}${clip}`}
                      className="w-full"
                    />
                  </div>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["compareFirst", g.first],
                      ["compareLatest", g.latest],
                    ] as const
                  ).map(([label, rec]) => (
                    <div key={label}>
                      <p className="text-sm font-bold">
                        {t(label)} ·{" "}
                        <span className="font-normal">{when(rec.createdAt)}</span>
                      </p>
                      <audio controls preload="none" src={rec.url} className="w-full" />
                    </div>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
