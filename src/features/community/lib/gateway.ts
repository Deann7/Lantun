import { z } from "zod";

import type { CachedPost, CachedPostDetail, CachedReply } from "@/core/data";
import { getBrowserClient } from "@/features/auth";

import { type ReportReason, type Section, sectionSchema } from "./validation";

const feedRow = z.object({
  id: z.string(),
  section: sectionSchema,
  title: z.string(),
  body: z.string(),
  author_alias: z.string().nullable(),
  is_sample: z.boolean().nullable(),
  is_verified_professional: z.boolean().nullable(),
  reply_count: z.number().nullable(),
  published_at: z.string().nullable(),
});

const replyRow = z.object({
  id: z.string(),
  post_id: z.string(),
  author_alias: z.string().nullable(),
  body: z.string(),
  created_at: z.string(),
  is_verified_professional: z.boolean().nullable(),
});

const mineRow = z.object({
  id: z.string(),
  section: sectionSchema,
  title: z.string(),
  status: z.enum(["pending", "published", "rejected", "hidden"]),
  reject_reason: z.string().nullable(),
  created_at: z.string(),
});

export type MyPost = z.infer<typeof mineRow>;

const ALIAS_FALLBACK = "Anggota Lantun";

function toPost(row: z.infer<typeof feedRow>): CachedPost {
  return {
    id: row.id,
    section: row.section,
    title: row.title,
    body: row.body,
    authorAlias: row.author_alias ?? ALIAS_FALLBACK,
    isSample: row.is_sample ?? false,
    isVerifiedProfessional: row.is_verified_professional ?? false,
    replyCount: row.reply_count ?? 0,
    publishedAt: row.published_at,
    cachedAt: Date.now(),
  };
}

function toReply(row: z.infer<typeof replyRow>): CachedReply {
  return {
    id: row.id,
    postId: row.post_id,
    authorAlias: row.author_alias ?? ALIAS_FALLBACK,
    body: row.body,
    createdAt: row.created_at,
    isVerifiedProfessional: row.is_verified_professional ?? false,
  };
}

export async function fetchFeed(section: Section): Promise<CachedPost[]> {
  const { data, error } = await getBrowserClient()
    .from("community_feed")
    .select(
      "id, section, title, body, author_alias, is_sample, is_verified_professional, reply_count, published_at",
    )
    .eq("section", section)
    .order("published_at", { ascending: false })
    .limit(50);
  if (error) throw new Error("feed_failed");
  return z.array(feedRow).parse(data).map(toPost);
}

export async function fetchPostDetail(id: string): Promise<CachedPostDetail | null> {
  const client = getBrowserClient();
  const postResult = await client
    .from("community_feed")
    .select(
      "id, section, title, body, author_alias, is_sample, is_verified_professional, reply_count, published_at",
    )
    .eq("id", id)
    .maybeSingle();
  if (postResult.error) throw new Error("post_failed");
  if (!postResult.data) return null;

  const repliesResult = await client
    .from("community_reply_feed")
    .select("id, post_id, author_alias, body, created_at, is_verified_professional")
    .eq("post_id", id)
    .order("created_at", { ascending: true })
    .limit(100);
  if (repliesResult.error) throw new Error("replies_failed");

  return {
    id,
    post: toPost(feedRow.parse(postResult.data)),
    replies: z.array(replyRow).parse(repliesResult.data).map(toReply),
    cachedAt: Date.now(),
  };
}

export type WriteResult = "ok" | "rateLimit" | "error";

function mapWriteError(error: { code?: string } | null): WriteResult {
  if (!error) return "ok";
  return error.code === "P0001" ? "rateLimit" : "error";
}

export async function createPost(input: {
  section: Section;
  title: string;
  body: string;
}): Promise<WriteResult> {
  const { error } = await getBrowserClient().from("community_posts").insert({
    section: input.section,
    title: input.title.trim(),
    body: input.body.trim(),
  });
  return mapWriteError(error);
}

export async function createReply(postId: string, body: string): Promise<WriteResult> {
  const { error } = await getBrowserClient()
    .from("community_replies")
    .insert({ post_id: postId, body: body.trim() });
  return mapWriteError(error);
}

export async function reportContent(input: {
  target: { postId: string } | { replyId: string };
  reason: ReportReason;
  note: string;
}): Promise<"ok" | "duplicate" | "error"> {
  const note = input.note.trim();
  const { error } = await getBrowserClient()
    .from("community_reports")
    .insert({
      post_id: "postId" in input.target ? input.target.postId : null,
      reply_id: "replyId" in input.target ? input.target.replyId : null,
      reason: input.reason,
      note: note.length > 0 ? note : null,
    });
  if (!error) return "ok";
  return error.code === "23505" ? "duplicate" : "error";
}

export async function fetchMyPosts(userId: string): Promise<MyPost[]> {
  const { data, error } = await getBrowserClient()
    .from("community_posts")
    .select("id, section, title, status, reject_reason, created_at")
    .eq("author_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error("mine_failed");
  return z.array(mineRow).parse(data);
}
