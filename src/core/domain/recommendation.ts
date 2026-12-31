import type { Level, Phrase, SessionSummary, Song } from "./types";

export const WEIGHTS = {
  genreArtist: 0.35,
  functional: 0.25,
  age: 0.2,
  chorus: 0.1,
  history: 0.1,
} as const;

export type ReasonCode = "genre" | "artist" | "functional" | "age" | "chorus" | "history";

export interface RecommendProfile {
  level: Level;
  birthYear: number | null;
  favoriteGenres: readonly string[];
  favoriteArtists: readonly string[];
}

export interface Recommendation {
  song: Song;
  score: number;
  reasons: ReasonCode[];
}

export interface RecommendInput {
  songs: readonly Song[];
  phrases: readonly Phrase[];
  profile: RecommendProfile;
  history: readonly SessionSummary[];
  now: number;
  limit?: number;
}

const DAY_MS = 86_400_000;

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function genreArtistScore(
  song: Song,
  profile: RecommendProfile,
): { score: number; reasons: ReasonCode[] } {
  const genres = profile.favoriteGenres.map(normalize);
  const artists = profile.favoriteArtists.map(normalize);
  const genreHit = genres.includes(normalize(song.genre));
  const artistHit = song.styleOf.some((a) => artists.includes(normalize(a)));
  const reasons: ReasonCode[] = [];
  if (genreHit) reasons.push("genre");
  if (artistHit) reasons.push("artist");
  return {
    score: genreHit || artistHit ? (genreHit && artistHit ? 1 : 0.8) : 0,
    reasons,
  };
}

/** Share of the 15–30 age window (years) that overlaps the song's era. */
export function ageProximityScore(birthYear: number | null, song: Song): number {
  if (birthYear === null) return 0;
  const from = birthYear + 15;
  const to = birthYear + 30;
  const overlap = Math.min(to, song.eraTo) - Math.max(from, song.eraFrom);
  return overlap <= 0 ? 0 : Math.min(1, overlap / (to - from));
}

function historyScore(
  song: Song,
  history: readonly SessionSummary[],
  now: number,
): number {
  const plays = history
    .filter((s) => s.songId === song.id)
    .sort((a, b) => b.startedAt - a.startedAt);
  const last = plays[0];
  if (!last) return 0.5;
  if (now - last.startedAt < DAY_MS) return 0.2;
  if (last.scorePct !== null && last.scorePct < 80) return 1;
  return 0.6;
}

export function recommendSongs({
  songs,
  phrases,
  profile,
  history,
  now,
  limit = 3,
}: RecommendInput): Recommendation[] {
  const byId = new Map(phrases.map((p) => [p.id, p]));
  const sameLevel = songs.filter((s) => s.level === profile.level);
  const pool =
    sameLevel.length >= limit ? sameLevel : songs.filter((s) => s.level <= profile.level);

  const scored = pool.map<Recommendation>((song) => {
    const ga = genreArtistScore(song, profile);
    const songPhrases = song.phraseIds
      .map((id) => byId.get(id))
      .filter((p): p is Phrase => !!p);
    const functional =
      songPhrases.length === 0
        ? 0
        : songPhrases.filter((p) => p.functional).length / songPhrases.length;
    const age = ageProximityScore(profile.birthYear, song);
    const chorus = Math.min(1, song.chorusRepeats / 3);
    const hist = historyScore(song, history, now);

    const score =
      ga.score * WEIGHTS.genreArtist +
      functional * WEIGHTS.functional +
      age * WEIGHTS.age +
      chorus * WEIGHTS.chorus +
      hist * WEIGHTS.history;

    const reasons: ReasonCode[] = [...ga.reasons];
    if (functional >= 0.5) reasons.push("functional");
    if (age >= 0.4) reasons.push("age");
    if (chorus >= 0.66) reasons.push("chorus");
    if (hist >= 0.6) reasons.push("history");

    return { song, score: Math.round(score * 1000) / 1000, reasons: reasons.slice(0, 3) };
  });

  return scored
    .sort((a, b) => b.score - a.score || a.song.id.localeCompare(b.song.id))
    .slice(0, limit);
}
