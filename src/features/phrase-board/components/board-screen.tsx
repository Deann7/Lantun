"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";

import { Kiki } from "@/components/brand";
import { Skeleton } from "@/components/ui/skeleton";
import { getPhrase, phrases } from "@/content";
import { useDataStore, useStoreQuery } from "@/core/data";
import { type Phrase, type PhraseCategory } from "@/core/domain";

import { useBoardPlayer } from "../hooks/use-board-player";
import { PhraseButton } from "./phrase-button";

const EVERYDAY: readonly PhraseCategory[] = ["needs", "feelings", "greeting"];

export function BoardScreen() {
  const t = useTranslations("board");
  const store = useDataStore();
  const query = useStoreQuery((s) => s.board.list());
  const items = useMemo(() => query.data ?? [], [query.data]);
  const attemptIds = useMemo(
    () => items.flatMap((i) => (i.bestAttemptId ? [i.bestAttemptId] : [])),
    [items],
  );
  const player = useBoardPlayer(attemptIds);

  const mine = items
    .map((item) => ({ item, phrase: getPhrase(item.phraseId) }))
    .filter((x): x is { item: (typeof items)[number]; phrase: Phrase } => !!x.phrase);

  const everyday = EVERYDAY.map((category) => ({
    category,
    list: phrases.filter(
      (p) => p.functional && p.category === category && p.level !== "C",
    ),
  })).filter((g) => g.list.length > 0);

  const togglePin = (phraseId: string) =>
    store.board.replaceAll(
      items.map((i) => (i.phraseId === phraseId ? { ...i, pinned: !i.pinned } : i)),
    );

  if (query.loading) return <Skeleton className="h-96 w-full rounded-3xl" />;

  return (
    <div className="space-y-8">
      <p className="text-lg text-muted-foreground">{t("intro")}</p>

      <section aria-labelledby="mine-title" className="space-y-3">
        <div>
          <h2 id="mine-title" className="text-2xl font-extrabold">
            {t("mine")}
          </h2>
          <p className="text-muted-foreground">{t("mineHint")}</p>
        </div>
        {mine.length === 0 ? (
          <div className="flex items-center gap-4 rounded-3xl bg-muted p-4">
            <Kiki pose="idle" className="size-16" />
            <p className="text-lg">{t("emptyMine")}</p>
          </div>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {mine.map(({ item, phrase }) => {
              const own = player.hasRecording(item.bestAttemptId);
              const key = `mine-${phrase.id}`;
              return (
                <li key={phrase.id}>
                  <PhraseButton
                    text={phrase.text}
                    ownVoice={own}
                    playing={player.playingKey === key}
                    pinned={item.pinned}
                    onPlay={() =>
                      player.play(key, phrase.text, own ? item.bestAttemptId : null)
                    }
                    onTogglePin={() => void togglePin(phrase.id)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="everyday-title" className="space-y-5">
        <div>
          <h2 id="everyday-title" className="text-2xl font-extrabold">
            {t("everyday")}
          </h2>
          <p className="text-muted-foreground">{t("everydayHint")}</p>
        </div>
        {everyday.map(({ category, list }) => (
          <div key={category} className="space-y-3">
            <h3 className="text-lg font-extrabold">{t(`categories.${category}`)}</h3>
            <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
              {list.map((phrase) => {
                const key = `all-${phrase.id}`;
                return (
                  <li key={phrase.id}>
                    <PhraseButton
                      text={phrase.text}
                      ownVoice={false}
                      playing={player.playingKey === key}
                      onPlay={() => player.play(key, phrase.text, null)}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
