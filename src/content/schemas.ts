import { z } from "zod";

import {
  clampBpm,
  GENRES,
  LEVELS,
  type Phrase,
  PHRASE_CATEGORIES,
  type Song,
  stressedIndicesOfWords,
  syllableCountFitsLevel,
} from "@/core/domain";

const levelSchema = z.enum(LEVELS);

const phraseSchema = z
  .object({
    id: z.string().min(1),
    text: z.string().min(1),
    words: z.array(z.array(z.string().min(1)).min(1)).min(1),
    category: z.enum(PHRASE_CATEGORIES),
    functional: z.boolean(),
    level: levelSchema,
  })
  .superRefine((p, ctx) => {
    const syllableCount = p.words.reduce((n, w) => n + w.length, 0);
    if (!syllableCountFitsLevel(p.level, syllableCount)) {
      ctx.addIssue({
        code: "custom",
        message: `${p.id}: ${syllableCount} syllables do not fit level ${p.level}`,
      });
    }
    const spelled = p.words.map((w) => w.join("")).join(" ");
    if (spelled !== p.text.toLowerCase().replace(/[^a-z ]/g, "")) {
      ctx.addIssue({
        code: "custom",
        message: `${p.id}: syllables do not spell the text`,
      });
    }
  })
  .transform<Phrase>((p) => ({
    ...p,
    syllables: p.words.flat(),
    stressIndices: stressedIndicesOfWords(p.words),
  }));

const songSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    genre: z.enum(GENRES),
    styleOf: z.array(z.string()),
    level: levelSchema,
    bpm: z.number().int(),
    phraseIds: z.array(z.string()).min(2),
    chorusPhraseId: z.string(),
    chorusRepeats: z.number().int().min(1).max(5),
    eraFrom: z.number().int(),
    eraTo: z.number().int(),
  })
  .refine((s) => s.bpm === clampBpm(s.level, s.bpm), {
    message: "bpm exceeds the level maximum",
    path: ["bpm"],
  })
  .refine((s) => s.phraseIds.includes(s.chorusPhraseId), {
    message: "chorus phrase must be part of the song",
    path: ["chorusPhraseId"],
  })
  .transform<Song>((s) => s);

export const phrasesSchema = z.array(phraseSchema);
export const songsSchema = z.array(songSchema);
const clipFile = z.string().regex(/^[a-f0-9]{12}\.mp3$/);
export const kikiVoiceSchema = z.object({
  voice: z.string(),
  clips: z.record(z.string(), clipFile),
  syllables: z.record(z.string(), z.object({ low: clipFile, high: clipFile })),
});

export function findContentIssues(
  phrases: readonly Phrase[],
  songs: readonly Song[],
): string[] {
  const issues: string[] = [];
  const ids = new Set(phrases.map((p) => p.id));
  if (ids.size !== phrases.length) issues.push("duplicate phrase ids");

  for (const song of songs) {
    for (const id of song.phraseIds) {
      const phrase = phrases.find((p) => p.id === id);
      if (!ids.has(id)) issues.push(`song ${song.id}: unknown phrase ${id}`);
      else if (phrase?.level !== song.level) {
        issues.push(
          `song ${song.id}: phrase ${id} is level ${phrase?.level}, song is ${song.level}`,
        );
      }
    }
  }
  return issues;
}
