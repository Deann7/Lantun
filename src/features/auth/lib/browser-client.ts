"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

import { createBrowserSupabaseClient } from "@/core";
import type { Database } from "@/types/database.types";

let cached: SupabaseClient<Database> | undefined;

export function getBrowserClient(): SupabaseClient<Database> {
  cached ??= createBrowserSupabaseClient();
  return cached;
}
