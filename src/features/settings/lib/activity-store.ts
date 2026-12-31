import { create } from "zustand";

interface ActivityState {
  /** True while an exercise turn, recording or scoring is in progress; reminders wait. */
  busy: boolean;
  setBusy: (busy: boolean) => void;
}

export const useActivityStore = create<ActivityState>()((set) => ({
  busy: false,
  setBusy: (busy) => set({ busy }),
}));
