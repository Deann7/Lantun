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

const questSchema = z
  .object({
    id: z.string().min(1),
    kind: z.enum(["song", "rhythm"]),
    title: z.string().min(1),
    description: z.string(),
    competency: z.string(),
    phraseId: z.string().nullable(),
    songId: z.string().nullable(),
    referenceText: z.string(),
    estimatedMinutes: z.number().int().positive(),
    minAttempts: z.number().int().positive(),
  })
  .refine((q) => (q.kind === "song" ? !!q.songId : !!q.phraseId), {
    message: "a song quest needs songId, a rhythm quest needs phraseId",
  });

export const programSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["illustrative", "reviewed"]),
  note: z.string(),
  tracks: z.array(
    z.object({
      level: levelSchema,
      days: z.array(
        z.object({
          day: z.number().int().positive(),
          title: z.string().min(1),
          focus: z.string(),
          quests: z.array(questSchema).min(1),
        }),
      ),
    }),
  ),
});
export type ProgramData = z.output<typeof programSchema>;

export function findProgramIssues(
  program: ProgramData,
  phrases: readonly Phrase[],
  songs: readonly Song[],
): string[] {
  const issues: string[] = [];
  const questIds = new Set<string>();
  for (const track of program.tracks) {
    track.days.forEach((day, index) => {
      if (day.day !== index + 1)
        issues.push(`track ${track.level}: day ${day.day} is out of order`);
      for (const quest of day.quests) {
        if (questIds.has(quest.id)) issues.push(`duplicate quest id ${quest.id}`);
        questIds.add(quest.id);
        const phrase = quest.phraseId
          ? phrases.find((p) => p.id === quest.phraseId)
          : null;
        const song = quest.songId ? songs.find((s) => s.id === quest.songId) : null;
        if (quest.phraseId && !phrase) issues.push(`quest ${quest.id}: unknown phrase`);
        if (quest.songId && !song) issues.push(`quest ${quest.id}: unknown song`);
        if ((phrase ?? song) && (phrase ?? song)?.level !== track.level) {
          issues.push(
            `quest ${quest.id}: content level differs from track ${track.level}`,
          );
        }
      }
    });
  }
  return issues;
}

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
