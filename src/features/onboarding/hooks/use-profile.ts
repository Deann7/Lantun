"use client";

import { useStoreQuery } from "@/core/data";

export function useProfile() {
  const state = useStoreQuery((store) => store.profile.get());
  return { profile: state.data ?? null, loading: state.loading };
}
