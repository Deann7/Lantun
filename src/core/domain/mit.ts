import { clampBpm } from "./levels";
import type { GuidePitch, Level, Phrase } from "./types";

export interface PlanSyllable {
  index: number;
  text: string;
  pitch: GuidePitch;
  startMs: number;
  durationMs: number;
}

export interface SyllablePlan {
  bpm: number;
  beatMs: number;
  leadInBeats: number;
  syllables: readonly PlanSyllable[];
  totalMs: number;
}

export interface BuildPlanInput {
  phrase: Phrase;
  level: Level;
  bpm: number;
  /** "rhythm" speaks every syllable on one pitch; "karaoke" lifts the stressed ones. */
  mode: "karaoke" | "rhythm";
  leadInBeats?: number;
}

export function buildSyllablePlan({
  phrase,
  level,
  bpm,
  mode,
  leadInBeats = 2,
}: BuildPlanInput): SyllablePlan {
  const safeBpm = clampBpm(level, bpm);
  const beatMs = 60_000 / safeBpm;
  const stressed = new Set(phrase.stressIndices);

  const syllables = phrase.syllables.map<PlanSyllable>((text, index) => ({
    index,
    text,
    pitch: mode === "karaoke" && stressed.has(index) ? "high" : "low",
    startMs: (leadInBeats + index) * beatMs,
    durationMs: beatMs * 0.85,
  }));

  return {
    bpm: safeBpm,
    beatMs,
    leadInBeats,
    syllables,
    totalMs: (leadInBeats + syllables.length) * beatMs,
  };
}

export function beatTimesMs(plan: SyllablePlan): number[] {
  return plan.syllables.map((s) => s.startMs);
}

/** Window around each syllable's beat used to attribute pitch frames to that syllable. */
export function syllableWindows(
  plan: SyllablePlan,
): { startMs: number; endMs: number }[] {
  const half = plan.beatMs / 2;
  return plan.syllables.map((s) => ({
    startMs: s.startMs - half,
    endMs: s.startMs + half,
  }));
}

/** Stress pattern of a word: the penultimate syllable (or the only one) is stressed. */
export function stressedIndicesOfWords(words: readonly (readonly string[])[]): number[] {
  const result: number[] = [];
  let offset = 0;
  for (const word of words) {
    const stressInWord = word.length >= 2 ? word.length - 2 : 0;
    result.push(offset + stressInWord);
    offset += word.length;
  }
  return result;
}
