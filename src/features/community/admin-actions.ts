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

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value));

const contentSchema = z.object({
  id: z.uuid().optional(),
  slug: z
    .string()
    .trim()
    .max(100)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  content_type: z.enum(["artikel", "tips", "video", "panduan", "sumber"]),
  category_slug: z.string().trim().min(1).max(60),
  title: z.string().trim().min(5).max(140),
  summary: z.string().trim().min(10).max(300),
  body: z.string().trim().max(60_000),
  cover_image_url: optionalText(500).pipe(z.url({ protocol: /^https$/ }).nullable()),
  cover_image_alt: optionalText(200),
  image_credit: optionalText(200),
  video_url: optionalText(500).pipe(z.url({ protocol: /^https$/ }).nullable()),
  video_provider: optionalText(10).pipe(
    z.enum(["youtube", "vimeo", "file", "other"]).nullable(),
  ),
  transcript: optionalText(20_000),
  source_name: optionalText(120),
  source_url: optionalText(500).pipe(z.url({ protocol: /^https$/ }).nullable()),
  author_name: optionalText(120),
  keywords: z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((k) => k.trim())
        .filter((k) => k.length > 0)
        .slice(0, 20),
    ),
  status: z.enum(["draft", "published", "archived"]),
  clinical_review_status: z.enum(["unreviewed", "in_review", "approved"]),
});

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "");

/** Creates or edits a library item. Row level security only lets admins write. */
export async function saveContentAction(formData: FormData): Promise<void> {
  const { id, ...values } = contentSchema.parse({
    id: text(formData, "id") || undefined,
    slug: text(formData, "slug"),
    content_type: text(formData, "content_type"),
    category_slug: text(formData, "category_slug"),
    title: text(formData, "title"),
    summary: text(formData, "summary"),
    body: text(formData, "body"),
    cover_image_url: text(formData, "cover_image_url"),
    cover_image_alt: text(formData, "cover_image_alt"),
    image_credit: text(formData, "image_credit"),
    video_url: text(formData, "video_url"),
    video_provider: text(formData, "video_provider"),
    transcript: text(formData, "transcript"),
    source_name: text(formData, "source_name"),
    source_url: text(formData, "source_url"),
    author_name: text(formData, "author_name"),
    keywords: text(formData, "keywords"),
    status: text(formData, "status"),
    clinical_review_status: text(formData, "clinical_review_status"),
  });
  if (!isSupabaseConfigured()) throw new Error("not_configured");

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("community_content").update(values).eq("id", id)
    : await supabase.from("community_content").insert(values);
  if (error) throw new Error("content_failed");
  revalidatePath("/admin/konten");
  revalidatePath("/komunitas");
}

const statusSchema = z.object({
  id: z.uuid(),
  status: z.enum(["draft", "published", "archived"]),
});

export async function setContentStatusAction(formData: FormData): Promise<void> {
  const parsed = statusSchema.parse({
    id: formData.get("id"),
    status: formData.get("status"),
  });
  if (!isSupabaseConfigured()) throw new Error("not_configured");

  const supabase = await createClient();
  const { error } = await supabase
    .from("community_content")
    .update({ status: parsed.status })
    .eq("id", parsed.id);
  if (error) throw new Error("content_failed");
  revalidatePath("/admin/konten");
  revalidatePath("/komunitas");
}
