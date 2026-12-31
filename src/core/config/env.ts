import { z } from "zod";

// Supabase now calls the browser key "publishable"; the older name "anon" is still accepted.
const envSchema = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  })
  .refine(
    (v) => v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? v.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      message:
        "set NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)",
      path: ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"],
    },
  )
  .transform((v) => ({
    NEXT_PUBLIC_SUPABASE_URL: v.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: (v.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      v.NEXT_PUBLIC_SUPABASE_ANON_KEY) as string,
  }));

export type Env = z.output<typeof envSchema>;

let cached: Env | undefined;

// NEXT_PUBLIC_* values must be read as literal property accesses so Next.js can inline them in the browser bundle.
function readRawEnv() {
  return {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

export function getEnv(): Env {
  if (cached) return cached;

  const result = envSchema.safeParse(readRawEnv());
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `Konfigurasi environment Lantun tidak valid.\n${details}\n` +
        "Salin .env.example menjadi .env.local lalu isi nilainya.",
    );
  }

  cached = result.data;
  return cached;
}

export function isSupabaseConfigured(): boolean {
  return envSchema.safeParse(readRawEnv()).success;
}
