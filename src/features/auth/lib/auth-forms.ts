import { z } from "zod";

/** Only same-site relative paths are allowed as a post-login redirect. */
export function safeNextPath(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\"))
    return fallback;
  return next;
}

export const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(72),
});

export const signUpSchema = credentialsSchema.extend({
  role: z.enum(["patient", "therapist"]),
  displayName: z.string().trim().max(80),
});

export type SignUpValues = z.infer<typeof signUpSchema>;
