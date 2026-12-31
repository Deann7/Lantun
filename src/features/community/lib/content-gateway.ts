import { z } from "zod";

import { getBrowserClient } from "@/features/auth";

import { CONTENT_TYPES, type ContentItem, type LibraryData } from "./library";

const itemRow = z.object({
  id: z.string(),
  slug: z.string(),
  content_type: z.enum(CONTENT_TYPES),
  category_slug: z.string(),
  title: z.string(),
  summary: z.string(),
  body: z.string(),
  cover_image_url: z.string().nullable(),
  cover_image_alt: z.string().nullable(),
  image_credit: z.string().nullable(),
  video_url: z.string().nullable(),
  video_provider: z.enum(["youtube", "vimeo", "file", "other"]).nullable(),
  transcript: z.string().nullable(),
  source_name: z.string().nullable(),
  source_url: z.string().nullable(),
  author_name: z.string().nullable(),
  keywords: z.array(z.string()),
  clinical_review_status: z.enum(["unreviewed", "in_review", "approved"]),
  published_at: z.string().nullable(),
});

const categoryRow = z.object({ slug: z.string(), label: z.string() });

const COLUMNS =
  "id, slug, content_type, category_slug, title, summary, body, cover_image_url, cover_image_alt, image_credit, video_url, video_provider, transcript, source_name, source_url, author_name, keywords, clinical_review_status, published_at";

function toItem(row: z.infer<typeof itemRow>): ContentItem {
  return {
    id: row.id,
    slug: row.slug,
    type: row.content_type,
    categorySlug: row.category_slug,
    title: row.title,
    summary: row.summary,
    body: row.body,
    coverImageUrl: row.cover_image_url,
    coverImageAlt: row.cover_image_alt,
    imageCredit: row.image_credit,
    videoUrl: row.video_url,
    videoProvider: row.video_provider,
    transcript: row.transcript,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    authorName: row.author_name,
    keywords: row.keywords,
    clinicalReviewStatus: row.clinical_review_status,
    publishedAt: row.published_at,
  };
}

/** Published content and the category list, newest first. */
export async function fetchLibrary(): Promise<LibraryData> {
  const client = getBrowserClient();
  const [items, categories] = await Promise.all([
    client
      .from("community_content")
      .select(COLUMNS)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(300),
    client.from("content_categories").select("slug, label").order("sort_order"),
  ]);
  if (items.error || categories.error) throw new Error("library_failed");
  return {
    items: z.array(itemRow).parse(items.data).map(toItem),
    categories: z.array(categoryRow).parse(categories.data),
  };
}

const CACHE_KEY = "lantun.library.v1";

const cachedSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      type: z.enum(CONTENT_TYPES),
      categorySlug: z.string(),
      title: z.string(),
      summary: z.string(),
      body: z.string(),
      coverImageUrl: z.string().nullable(),
      coverImageAlt: z.string().nullable(),
      imageCredit: z.string().nullable(),
      videoUrl: z.string().nullable(),
      videoProvider: z.enum(["youtube", "vimeo", "file", "other"]).nullable(),
      transcript: z.string().nullable(),
      sourceName: z.string().nullable(),
      sourceUrl: z.string().nullable(),
      authorName: z.string().nullable(),
      keywords: z.array(z.string()),
      clinicalReviewStatus: z.enum(["unreviewed", "in_review", "approved"]),
      publishedAt: z.string().nullable(),
    }),
  ),
  categories: z.array(categoryRow),
});

/** The last list that loaded, so opened articles still read offline. */
export async function readLibraryCache(): Promise<LibraryData | undefined> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? cachedSchema.parse(JSON.parse(raw)) : undefined;
  } catch {
    return undefined;
  }
}

export async function writeLibraryCache(data: LibraryData): Promise<void> {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Storage may be full or blocked; the library still works online.
  }
}
