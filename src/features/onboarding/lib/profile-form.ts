import { z } from "zod";

export const SCREENING_ANSWERS = ["yes", "sometimes", "no"] as const;
export type ScreeningAnswer = (typeof SCREENING_ANSWERS)[number];

/** Only a clear "not yet" on either question suggests seeing a health professional first. */
export function screeningPassed(answers: readonly ScreeningAnswer[]): boolean {
  return answers.length > 0 && answers.every((a) => a !== "no");
}

export const MIN_BIRTH_YEAR = 1920;

export function createProfileFormSchema(maxYear: number) {
  return z.object({
    alias: z.string().trim().min(1).max(60),
    birthYear: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || (/^\d{4}$/.test(v) && +v >= MIN_BIRTH_YEAR && +v <= maxYear),
      ),
  });
}

export type ProfileFormValues = z.infer<ReturnType<typeof createProfileFormSchema>>;

export function parseBirthYear(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}
