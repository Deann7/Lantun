import {
  type Level,
  resolveGuideVolume,
  type SupportLevel,
  type TrainingStep,
} from "@/core/domain";

export type TurnRole = "kiki" | "patient";
export type FlowStatus = "ready" | "playing" | "scoring" | "finished";

/** A = Kiki sings (never scored); B = the patient sings (recorded and scored). */
export const STEP_TURNS: Record<TrainingStep, readonly TurnRole[]> = {
  1: ["kiki"],
  2: ["kiki", "patient"],
  3: ["kiki", "patient"],
  4: ["patient"],
  5: ["patient"],
};

export interface FlowState {
  phraseIndex: number;
  step: TrainingStep;
  turnIndex: number;
  status: FlowStatus;
  stoppedEarly: boolean;
}

export type FlowEvent =
  | { type: "play" }
  | { type: "turn-ended" }
  | { type: "score-done" }
  | { type: "repeat-step" }
  | { type: "skip-step" }
  | { type: "abort-turn" }
  | { type: "stop" };

export function initialFlow(): FlowState {
  return { phraseIndex: 0, step: 1, turnIndex: 0, status: "ready", stoppedEarly: false };
}

export function currentTurn(state: FlowState): TurnRole {
  return STEP_TURNS[state.step][state.turnIndex] ?? "patient";
}

function advance(state: FlowState, phraseCount: number): FlowState {
  if (state.step < 5) {
    return {
      ...state,
      step: (state.step + 1) as TrainingStep,
      turnIndex: 0,
      status: "ready",
    };
  }
  if (state.phraseIndex + 1 < phraseCount) {
    return {
      ...state,
      phraseIndex: state.phraseIndex + 1,
      step: 1,
      turnIndex: 0,
      status: "ready",
    };
  }
  return { ...state, status: "finished" };
}

export function reduceFlow(
  state: FlowState,
  event: FlowEvent,
  phraseCount: number,
): FlowState {
  if (state.status === "finished") return state;

  switch (event.type) {
    case "play":
      return state.status === "ready" ? { ...state, status: "playing" } : state;

    case "turn-ended": {
      if (state.status !== "playing") return state;
      if (currentTurn(state) === "patient") return { ...state, status: "scoring" };
      const hasNextTurn = state.turnIndex + 1 < STEP_TURNS[state.step].length;
      return hasNextTurn
        ? { ...state, turnIndex: state.turnIndex + 1, status: "ready" }
        : advance(state, phraseCount);
    }

    case "score-done":
      return state.status === "scoring" ? advance(state, phraseCount) : state;

    case "repeat-step":
      return state.status === "ready" || state.status === "scoring"
        ? { ...state, turnIndex: 0, status: "ready" }
        : state;

    case "skip-step":
      return state.status === "ready" ? advance(state, phraseCount) : state;

    case "abort-turn":
      return state.status === "playing" ? { ...state, status: "ready" } : state;

    case "stop":
      return { ...state, status: "finished", stoppedEarly: true };
  }
}

export function supportForStep(step: TrainingStep): SupportLevel {
  if (step <= 2) return "full";
  return step === 3 ? "partial" : "independent";
}

export interface GuideSettings {
  volume: number;
  /** Ramp the guide to silence while the patient performs. */
  fadeOut: boolean;
}

const KIKI_VOLUME = 0.8;

export function guideSettings(
  step: TrainingStep,
  role: TurnRole,
  level: Level,
  overrideVolume: number | null,
): GuideSettings {
  if (role === "kiki") return { volume: KIKI_VOLUME, fadeOut: false };
  const levelVolume = resolveGuideVolume(level, overrideVolume);
  if (step === 2) return { volume: levelVolume, fadeOut: false };
  if (step === 3) return { volume: levelVolume, fadeOut: true };
  return { volume: 0, fadeOut: false };
}

export const STEP_COUNT = 5;
