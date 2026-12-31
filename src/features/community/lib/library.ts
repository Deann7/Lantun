export const CONTENT_TYPES = ["artikel", "tips", "video", "panduan", "sumber"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export type ClinicalReviewStatus = "unreviewed" | "in_review" | "approved";

export interface ContentItem {
  id: string;
  slug: string;
  type: ContentType;
  categorySlug: string;
  title: string;
  summary: string;
  body: string;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  imageCredit: string | null;
  videoUrl: string | null;
  videoProvider: "youtube" | "vimeo" | "file" | "other" | null;
  transcript: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  authorName: string | null;
  keywords: string[];
  clinicalReviewStatus: ClinicalReviewStatus;
  publishedAt: string | null;
}

export interface ContentCategory {
  slug: string;
  label: string;
}

export interface LibraryData {
  items: ContentItem[];
  categories: ContentCategory[];
}

/** Lower case without accents, so "Pemulihan" matches "pemulihan" and "café" matches "cafe". */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export function splitParagraphs(body: string): string[] {
  return body
    .split(/\n\s*\n/u)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

const WORDS_PER_MINUTE = 180;

/** At least one minute, rounded up, for slow and careful reading. */
export function readingMinutes(text: string): number {
  const words = text.trim().split(/\s+/u).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

export interface LibraryFilter {
  type: ContentType | "semua";
  category: string | "semua";
  query: string;
}

/**
 * Filters by type and category, then searches title, summary, category, keywords and body.
 * Every word of the query must appear somewhere, so more words narrow the result.
 */
export function filterContent(
  items: readonly ContentItem[],
  filter: LibraryFilter,
  categories: readonly ContentCategory[] = [],
): ContentItem[] {
  const labelBySlug = new Map(categories.map((c) => [c.slug, c.label]));
  const words = normalizeText(filter.query)
    .split(/\s+/u)
    .filter((w) => w.length > 0);

  return items.filter((item) => {
    if (filter.type !== "semua" && item.type !== filter.type) return false;
    if (filter.category !== "semua" && item.categorySlug !== filter.category) return false;
    if (words.length === 0) return true;
    const haystack = normalizeText(
      [
        item.title,
        item.summary,
        labelBySlug.get(item.categorySlug) ?? item.categorySlug,
        item.keywords.join(" "),
        item.body,
      ].join(" "),
    );
    return words.every((w) => haystack.includes(w));
  });
}

/** Embed address for the video providers that allow it; null means "open the link instead". */
export function videoEmbedUrl(
  url: string,
  provider: ContentItem["videoProvider"],
): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (provider === "youtube" || host === "youtu.be" || host.endsWith("youtube.com")) {
      const id =
        host === "youtu.be"
          ? parsed.pathname.slice(1)
          : (parsed.searchParams.get("v") ?? parsed.pathname.split("/").pop() ?? "");
      return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (provider === "vimeo" || host.endsWith("vimeo.com")) {
      const id = parsed.pathname.split("/").filter(Boolean).pop() ?? "";
      return /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export const isReviewed = (item: Pick<ContentItem, "clinicalReviewStatus">): boolean =>
  item.clinicalReviewStatus === "approved";
