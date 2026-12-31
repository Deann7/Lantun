"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

import { ChoiceChip } from "@/components/common/choice-chip";
import { Button } from "@/components/ui/button";
import { songs } from "@/content";
import { GENRES } from "@/core/domain";

export interface TasteValue {
  genres: string[];
  artists: string[];
}

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function TasteStep({
  initial,
  onNext,
  onBack,
}: {
  initial: TasteValue;
  onNext: (value: TasteValue) => void;
  onBack: () => void;
}) {
  const t = useTranslations("onboarding");
  const tg = useTranslations("genres");
  const [genres, setGenres] = useState(initial.genres);
  const [artists, setArtists] = useState(initial.artists);
  const styles = useMemo(() => [...new Set(songs.flatMap((s) => s.styleOf))].sort(), []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold">{t("tasteTitle")}</h2>
        <p className="mt-1 text-muted-foreground">{t("tasteHint")}</p>
      </div>
      <div role="group" aria-label={t("tasteTitle")} className="flex flex-wrap gap-3">
        {GENRES.map((g) => (
          <ChoiceChip
            key={g}
            selected={genres.includes(g)}
            onToggle={() => setGenres(toggle(genres, g))}
          >
            {tg(g)}
          </ChoiceChip>
        ))}
      </div>
      <div role="group" className="flex flex-wrap gap-3">
        {styles.map((a) => (
          <ChoiceChip
            key={a}
            selected={artists.includes(a)}
            onToggle={() => setArtists(toggle(artists, a))}
          >
            {a}
          </ChoiceChip>
        ))}
      </div>
      <div className="flex gap-3">
        <Button variant="outline" size="xl" onClick={onBack}>
          {t("back")}
        </Button>
        <Button
          variant="pressable"
          size="xl"
          className="flex-1"
          onClick={() => onNext({ genres, artists })}
        >
          {t("next")}
        </Button>
      </div>
    </div>
  );
}
