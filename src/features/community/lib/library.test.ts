import { describe, expect, it } from "vitest";

import {
  type ContentItem,
  filterContent,
  normalizeText,
  readingMinutes,
  splitParagraphs,
  videoEmbedUrl,
} from "./library";

const item = (over: Partial<ContentItem>): ContentItem => ({
  id: "1",
  slug: "a",
  type: "artikel",
  categorySlug: "latihan-bicara",
  title: "Latihan bicara di rumah",
  summary: "Langkah sederhana untuk pendamping",
  body: "Duduklah berdampingan dan beri waktu.\n\nPuji usahanya.",
  coverImageUrl: null,
  coverImageAlt: null,
  imageCredit: null,
  videoUrl: null,
  videoProvider: null,
  transcript: null,
  sourceName: null,
  sourceUrl: null,
  authorName: null,
  keywords: ["pendamping"],
  clinicalReviewStatus: "unreviewed",
  publishedAt: null,
  ...over,
});

const items = [
  item({}),
  item({ id: "2", slug: "b", type: "tips", categorySlug: "tips-rehabilitasi", title: "Memberi waktu", summary: "Sabar menunggu", body: "Tunggu dengan tenang.", keywords: ["sabar"] }),
  item({ id: "3", slug: "c", type: "video", categorySlug: "video-demonstrasi", title: "Demonstrasi", summary: "Contoh gerak mulut", body: "" }),
];
const categories = [
  { slug: "latihan-bicara", label: "Latihan Bicara" },
  { slug: "tips-rehabilitasi", label: "Tips Rehabilitasi" },
  { slug: "video-demonstrasi", label: "Video Demonstrasi" },
];
const all = { type: "semua", category: "semua", query: "" } as const;

describe("filterContent", () => {
  it("filters by type and category", () => {
    expect(filterContent(items, { ...all, type: "tips" }).map((i) => i.id)).toEqual(["2"]);
    expect(filterContent(items, { ...all, category: "video-demonstrasi" }).map((i) => i.id)).toEqual(["3"]);
    expect(filterContent(items, all)).toHaveLength(3);
  });

  it("searches title, summary, category label, keywords and body without caring about case or accents", () => {
    expect(filterContent(items, { ...all, query: "SABAR" }, categories).map((i) => i.id)).toEqual(["2"]);
    expect(filterContent(items, { ...all, query: "gerak mulut" }, categories).map((i) => i.id)).toEqual(["3"]);
    expect(filterContent(items, { ...all, query: "tips rehabilitasi" }, categories).map((i) => i.id)).toEqual(["2"]);
    expect(filterContent(items, { ...all, query: "tenang" }, categories).map((i) => i.id)).toEqual(["2"]);
  });

  it("needs every word of the query, and returns nothing for a miss", () => {
    expect(filterContent(items, { ...all, query: "latihan sabar" }, categories)).toEqual([]);
    expect(filterContent(items, { ...all, query: "zzz" }, categories)).toEqual([]);
  });
});

describe("text helpers", () => {
  it("strips accents and splits paragraphs on blank lines", () => {
    expect(normalizeText("Café Pemulihan")).toBe("cafe pemulihan");
    expect(splitParagraphs("Satu.\n\n  Dua.\n\n\nTiga.")).toEqual(["Satu.", "Dua.", "Tiga."]);
    expect(splitParagraphs("  ")).toEqual([]);
  });

  it("estimates reading time in whole minutes, at least one", () => {
    expect(readingMinutes("kata ".repeat(10))).toBe(1);
    expect(readingMinutes("kata ".repeat(400))).toBe(3);
  });
});

describe("videoEmbedUrl", () => {
  it("builds privacy-friendly embeds only for known providers", () => {
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=abcDEF12345", "youtube")).toBe("https://www.youtube-nocookie.com/embed/abcDEF12345");
    expect(videoEmbedUrl("https://youtu.be/abcDEF12345", null)).toBe("https://www.youtube-nocookie.com/embed/abcDEF12345");
    expect(videoEmbedUrl("https://vimeo.com/123456", "vimeo")).toBe("https://player.vimeo.com/video/123456");
    expect(videoEmbedUrl("https://example.com/v.mp4", "file")).toBeNull();
    expect(videoEmbedUrl("not a url", "youtube")).toBeNull();
  });
});
