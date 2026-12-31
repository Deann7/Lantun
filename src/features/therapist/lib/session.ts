import { redirect } from "next/navigation";

import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/core/supabase/server";

export type TherapistContext =
  | { status: "not-configured" }
  | { status: "ok"; supabase: Awaited<ReturnType<typeof createClient>>; userId: string };

/** Server-side gate for every therapist page: signed in and holding the therapist role. */
export async function requireTherapist(next: string): Promise<TherapistContext> {
  if (!isSupabaseConfigured()) return { status: "not-configured" };

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`);

  const profile = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile.data?.role !== "therapist") redirect("/home");

  return { status: "ok", supabase, userId: data.user.id };
}
