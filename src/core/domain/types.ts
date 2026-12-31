export const LEVELS = ["A", "B", "C"] as const;
export type Level = (typeof LEVELS)[number];

export const SUPPORT_LEVELS = ["full", "partial", "independent"] as const;
export type SupportLevel = (typeof SUPPORT_LEVELS)[number];

export const TRAINING_MODES = ["karaoke", "rhythm", "mixed"] as const;
export type TrainingMode = (typeof TRAINING_MODES)[number];

export const MOODS = ["good", "okay", "tired"] as const;
export type Mood = (typeof MOODS)[number];

export type Score = 0 | 1 | 2;
export type TrainingStep = 1 | 2 | 3 | 4 | 5;
export type GuidePitch = "low" | "high";

export const PHRASE_CATEGORIES = [
  "needs",
  "greeting",
  "feelings",
  "family",
  "daily",
] as const;
export type PhraseCategory = (typeof PHRASE_CATEGORIES)[number];

export const GENRES = [
  "pop-lawas",
  "dangdut",
  "keroncong",
  "campursari",
  "religi",
  "pop-ceria",
] as const;
export type Genre = (typeof GENRES)[number];

export interface Phrase {
  id: string;
  text: string;
  words: readonly (readonly string[])[];
  syllables: readonly string[];
  /** Indices (into `syllables`) of stressed syllables; these are sung on the high pitch. */
  stressIndices: readonly number[];
  category: PhraseCategory;
  functional: boolean;
  level: Level;
}

export interface Song {
  id: string;
  title: string;
  genre: Genre;
  /** Artists whose musical style this original melody resembles (no lyrics are borrowed). */
  styleOf: readonly string[];
  level: Level;
  bpm: number;
  phraseIds: readonly string[];
  chorusPhraseId: string;
  chorusRepeats: number;
  /** Years in which the style was most popular. */
  eraFrom: number;
  eraTo: number;
}

export interface PitchFrame {
  tMs: number;
  hz: number | null;
  /** Signal energy of the frame (0..1); absent in contours recorded before it was measured. */
  rms?: number;
}

export interface AttemptScores {
  rhythm: Score;
  intonation: Score | null;
  clarity: Score | null;
  therapistClarity?: Score | null;
}

export interface AttemptRecord extends AttemptScores {
  id: string;
  sessionId: string;
  phraseId: string;
  step: TrainingStep;
  support: SupportLevel;
  hasRecording: boolean;
  createdAt: number;
}

export interface SessionSummary {
  id: string;
  level: Level;
  mode: TrainingMode;
  songId: string | null;
  startedAt: number;
  scorePct: number | null;
}
