import {
  type AcousticMetrics,
  analyzeAttempt,
  beatTimesMs,
  type Level,
  type PitchFrame,
  type Score,
  scoreIntonation,
  scoreRhythm,
  type SyllablePlan,
  syllableWindows,
} from "@/core/domain";

export interface TurnEvaluationInput {
  plan: SyllablePlan;
  mode: "karaoke" | "rhythm";
  level: Level;
  latencyMs: number;
  tapTimesMs: readonly number[];
  contour: readonly PitchFrame[];
}

export interface TurnEvaluation {
  rhythm: Score;
  /** Karaoke only; null when too little of the turn was voiced or no mic was available. */
  intonation: Score | null;
  /** Experimental measures of what the microphone heard; null without a usable recording. */
  acoustic: AcousticMetrics | null;
}

export function evaluatePatientTurn(input: TurnEvaluationInput): TurnEvaluation {
  const { plan, mode, level, latencyMs, tapTimesMs, contour } = input;
  const rhythm = scoreRhythm(beatTimesMs(plan), tapTimesMs, latencyMs, level).score;
  const intonation =
    mode === "karaoke"
      ? scoreIntonation({
          contour,
          windows: syllableWindows(plan),
          targetPitches: plan.syllables.map((s) => s.pitch),
        })
      : null;
  return { rhythm, intonation, acoustic: analyzeAttempt(contour, beatTimesMs(plan)) };
}
