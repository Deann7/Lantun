"use client";

import { useCallback, useEffect, useState } from "react";

import { isSupabaseConfigured } from "@/core";

import { getBrowserClient } from "../lib/browser-client";

export type AccountRole = "patient" | "therapist";

export interface AuthUser {
  id: string;
  email: string;
  role: AccountRole | null;
}

interface AuthState {
  loading: boolean;
  user: AuthUser | null;
}

async function loadUser(): Promise<AuthUser | null> {
  const client = getBrowserClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return null;
  const profile = await client
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  const role = profile.data?.role;
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    role: role === "patient" || role === "therapist" ? role : null,
  };
}

export function useAuth() {
  const configured = isSupabaseConfigured();
  const [state, setState] = useState<AuthState>({ loading: configured, user: null });

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const refresh = () =>
      loadUser()
        .catch(() => null)
        .then((user) => active && setState({ loading: false, user }));

    void refresh();
    const { data } = getBrowserClient().auth.onAuthStateChange(() => void refresh());
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [configured]);

  const signOut = useCallback(async () => {
    await getBrowserClient().auth.signOut();
  }, []);

  return { configured, loading: state.loading, user: state.user, signOut };
}
