import { create } from "zustand";

import type { ArticulationMedia } from "@/core/data";

interface ArticulationState {
  /** Phrase id → reviewed demonstration; empty until media is published. */
  media: Record<string, ArticulationMedia>;
  setMedia: (media: Record<string, ArticulationMedia>) => void;
}

export const useArticulationStore = create<ArticulationState>()((set) => ({
  media: {},
  setMedia: (media) => set({ media }),
}));
