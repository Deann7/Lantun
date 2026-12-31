import type { Phrase } from "@/core/domain";
import { cn } from "@/lib/utils";

export function PhraseDisplay({
  phrase,
  activeIndex,
  showStress,
}: {
  phrase: Phrase;
  activeIndex: number | null;
  /** Karaoke lifts the stressed (high-pitch) syllables; rhythm mode keeps one line. */
  showStress: boolean;
}) {
  const stressed = new Set(phrase.stressIndices);
  const starts = phrase.words.map((_, i) =>
    phrase.words.slice(0, i).reduce((n, w) => n + w.length, 0),
  );

  return (
    <p
      aria-label={phrase.text}
      className="flex flex-wrap justify-center gap-x-5 gap-y-3 text-center phrase-text"
    >
      {phrase.words.map((word, wordIndex) => {
        const start = starts[wordIndex] ?? 0;
        return (
          <span key={wordIndex} aria-hidden="true" className="inline-flex items-end">
            {word.map((syllable, i) => {
              const index = start + i;
              const high = showStress && stressed.has(index);
              return (
                <span
                  key={index}
                  data-active={activeIndex === index}
                  className={cn(
                    "rounded-2xl px-1.5 transition-[transform,background-color] duration-200",
                    high && "-translate-y-3 underline decoration-4 underline-offset-8",
                    activeIndex === index && "bg-primary text-primary-foreground",
                  )}
                >
                  {syllable}
                </span>
              );
            })}
          </span>
        );
      })}
    </p>
  );
}
