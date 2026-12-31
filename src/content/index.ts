import type { Phrase, Song } from "@/core/domain";

import kikiVoiceJson from "./kiki-voice.json";
import phrasesJson from "./phrases.json";
import {
  findContentIssues,
  kikiVoiceSchema,
  phrasesSchema,
  songsSchema,
} from "./schemas";
import songsJson from "./songs.json";

export const phrases: readonly Phrase[] = phrasesSchema.parse(phrasesJson);
export const songs: readonly Song[] = songsSchema.parse(songsJson);

const kikiVoice = kikiVoiceSchema.parse(kikiVoiceJson);

/** Pre-generated clips of Kiki's voice, served from /voice/kiki. */
export const KIKI_VOICE = { baseUrl: "/voice/kiki/", clips: kikiVoice.clips } as const;

/** Kiki's sung syllables: a low and a high clip (a minor third apart) per syllable. */
export const KIKI_SINGING = {
  baseUrl: "/voice/kiki/",
  syllables: kikiVoice.syllables,
} as const;

const issues = findContentIssues(phrases, songs);
if (issues.length > 0) {
  throw new Error(`Konten Lantun tidak valid:\n${issues.join("\n")}`);
}

const phraseById = new Map(phrases.map((p) => [p.id, p]));
const songById = new Map(songs.map((s) => [s.id, s]));

export const getPhrase = (id: string): Phrase | undefined => phraseById.get(id);
export const getSong = (id: string): Song | undefined => songById.get(id);
