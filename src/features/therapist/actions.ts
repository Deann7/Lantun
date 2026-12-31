"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { isSupabaseConfigured } from "@/core/config/env";
import { LEVELS, TRAINING_MODES } from "@/core/domain";
import { createClient } from "@/core/supabase/server";

export type RedeemState = { status: "idle" | "ok" | "invalid" | "forbidden" | "error" };

const codeSchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{6}$/);

export async function redeemCodeAction(
  _prev: RedeemState,
  formData: FormData,
): Promise<RedeemState> {
  const code = codeSchema.safeParse(formData.get("code"));
  if (!code.success) return { status: "invalid" };
  if (!isSupabaseConfigured()) return { status: "error" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("redeem_invite_code", { code: code.data });
  if (!error) {
    revalidatePath("/therapist");
    return { status: "ok" };
  }
  if (error.code === "P0002") return { status: "invalid" };
  if (error.code === "42501") return { status: "forbidden" };
  return { status: "error" };
}

const reviewSchema = z.object({
  attemptId: z.uuid(),
  patientId: z.uuid(),
  clarity: z.coerce.number().int().min(0).max(2),
  note: z.string().trim().max(1000),
});

export async function reviewAttemptAction(formData: FormData): Promise<void> {
  const parsed = reviewSchema.parse({
    attemptId: formData.get("attemptId"),
    patientId: formData.get("patientId"),
    clarity: formData.get("clarity"),
    note: formData.get("note") ?? "",
  });

  const supabase = await createClient();
  const { error } = await supabase.rpc("review_attempt", {
    attempt_id: parsed.attemptId,
    clarity: parsed.clarity,
    note: parsed.note,
  });
  if (error) throw new Error("review_failed");
  revalidatePath(`/therapist/patients/${parsed.patientId}`);
}

const planSchema = z.object({
  patientId: z.uuid(),
  level: z.enum(LEVELS),
  mode: z.enum(TRAINING_MODES),
});

export async function setPlanAction(formData: FormData): Promise<void> {
  const parsed = planSchema.parse({
    patientId: formData.get("patientId"),
    level: formData.get("level"),
    mode: formData.get("mode"),
  });

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_patient_plan", {
    pid: parsed.patientId,
    level: parsed.level,
    mode: parsed.mode,
  });
  if (error) throw new Error("plan_failed");
  revalidatePath(`/therapist/patients/${parsed.patientId}`);
  revalidatePath("/therapist");
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
