import type { JourneyDay, Level, Phrase, Quest, Song } from "@/core/domain";

import kikiVoiceJson from "./kiki-voice.json";
import phrasesJson from "./phrases.json";
import programJson from "./program.json";
import {
  findContentIssues,
  findProgramIssues,
  kikiVoiceSchema,
  phrasesSchema,
  programSchema,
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

const issues = [
  ...findContentIssues(phrases, songs),
  ...findProgramIssues(programSchema.parse(programJson), phrases, songs),
];
if (issues.length > 0) {
  throw new Error(`Konten Lantun tidak valid:\n${issues.join("\n")}`);
}

const program = programSchema.parse(programJson);

/** Whether the daily program has been reviewed by a therapist; false while it is only an example. */
export const PROGRAM_REVIEWED = program.status === "reviewed";

/** Days of the rehabilitation journey for a level. The number of days is not fixed. */
export function getJourney(level: Level): readonly JourneyDay[] {
  const track = program.tracks.find((t) => t.level === level);
  return (track?.days ?? []).map((day) => ({
    ...day,
    quests: day.quests.map<Quest>((q) => ({ ...q, level })),
  }));
}

const questById = new Map(
  program.tracks.flatMap((t) =>
    t.days.flatMap((d) =>
      d.quests.map((q) => [q.id, { ...q, level: t.level } as Quest] as const),
    ),
  ),
);

export const getQuest = (id: string): Quest | undefined => questById.get(id);

const phraseById = new Map(phrases.map((p) => [p.id, p]));
const songById = new Map(songs.map((s) => [s.id, s]));

export const getPhrase = (id: string): Phrase | undefined => phraseById.get(id);
export const getSong = (id: string): Song | undefined => songById.get(id);
