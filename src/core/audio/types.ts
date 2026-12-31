export interface PitchFrame {
  tMs: number;
  hz: number | null;
  /** Signal energy of the frame (0..1); absent in contours recorded before it was measured. */
  rms?: number;
}

export type GuidePitch = "low" | "high";
