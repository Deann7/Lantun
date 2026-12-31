"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { isSupabaseConfigured } from "@/core/config/env";
import { createClient } from "@/core/supabase/server";

const schema = z.object({
  kind: z.enum(["post", "reply"]),
  id: z.uuid(),
  action: z.enum(["publish", "reject", "hide"]),
  reason: z.string().trim().max(300),
});

/** Calls the admin-only moderation RPCs; the database re-checks the admin role. */
export async function moderateAction(formData: FormData): Promise<void> {
  const parsed = schema.parse({
    kind: formData.get("kind"),
    id: formData.get("id"),
    action: formData.get("action"),
    reason: formData.get("reason") ?? "",
  });
  if (!isSupabaseConfigured()) throw new Error("not_configured");

  const supabase = await createClient();
  const reason = parsed.reason.length > 0 ? parsed.reason : undefined;
  const { error } =
    parsed.kind === "post"
      ? await supabase.rpc("moderate_post", {
          post_id: parsed.id,
          action: parsed.action,
          reason,
        })
      : await supabase.rpc("moderate_reply", {
          reply_id: parsed.id,
          action: parsed.action,
          reason,
        });
  if (error) throw new Error("moderation_failed");
  revalidatePath("/admin/moderasi");
}
