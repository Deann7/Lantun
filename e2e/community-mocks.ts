import type { Page } from "@playwright/test";

export const POST_ID = "a0000000-0000-4000-8000-000000000001";
const FEED_ROW = {
  id: POST_ID,
  section: "cerita",
  title: "Pagi yang pelan di teras",
  body: "Kami duduk di teras setiap pagi. Kami bernyanyi pelan bersama. Hari ini terasa tenang.",
  author_alias: "Keluarga Contoh",
  is_sample: true,
  is_verified_professional: false,
  reply_count: 0,
  published_at: "2026-01-01T00:00:00Z",
};
const ILMU_ROW = {
  ...FEED_ROW,
  id: "a0000000-0000-4000-8000-000000000004",
  section: "ilmu",
  title: "Memberi waktu untuk menjawab",
  body: "Beri jeda sebelum bertanya lagi. Satu pertanyaan sederhana sudah cukup.",
};

function json(data: unknown) {
  return { status: 200, contentType: "application/json", body: JSON.stringify(data) };
}

export const ARTICLE_SLUG = "cara-berlatih-di-rumah";
const ARTICLE_ROW = {
  id: "b0000000-0000-4000-8000-000000000001",
  slug: ARTICLE_SLUG,
  content_type: "panduan",
  category_slug: "latihan-di-rumah",
  title: "Cara berlatih di rumah",
  summary: "Panduan singkat untuk pendamping.",
  body: "Duduklah berdampingan dan beri waktu.\n\nPuji usaha, bukan hasilnya.\n\nBerhenti bila pasien lelah.",
  cover_image_url: null,
  cover_image_alt: null,
  image_credit: null,
  video_url: null,
  video_provider: null,
  transcript: null,
  source_name: null,
  source_url: null,
  author_name: "Tim Lantun",
  keywords: ["pendamping"],
  clinical_review_status: "unreviewed",
  published_at: "2026-01-02T00:00:00Z",
};
const TIPS_ROW = {
  ...ARTICLE_ROW,
  id: "b0000000-0000-4000-8000-000000000002",
  slug: "memberi-waktu",
  content_type: "tips",
  category_slug: "tips-rehabilitasi",
  title: "Memberi waktu untuk menjawab",
  summary: "Sabar menunggu saat mencari kata.",
  body: "Tunggu dengan tenang.",
  keywords: ["sabar"],
};
const CATEGORIES = [
  { slug: "latihan-di-rumah", label: "Latihan di Rumah" },
  { slug: "tips-rehabilitasi", label: "Tips Rehabilitasi" },
];

export async function mockCommunity(page: Page) {
  await page.route("**/rest/v1/community_content**", (route) =>
    route.fulfill(json([ARTICLE_ROW, TIPS_ROW])),
  );
  await page.route("**/rest/v1/content_categories**", (route) =>
    route.fulfill(json(CATEGORIES)),
  );
  await page.route("**/rest/v1/community_feed**", (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.has("id")) return route.fulfill(json(FEED_ROW));
    const rows = url.searchParams.get("section") === "eq.ilmu" ? [ILMU_ROW] : [FEED_ROW];
    return route.fulfill(json(rows));
  });
  await page.route("**/rest/v1/community_reply_feed**", (route) =>
    route.fulfill(json([])),
  );
  await page.route("**/auth/v1/user**", (route) =>
    route.fulfill({ status: 401, contentType: "application/json", body: "{}" }),
  );
}

export async function mockSpeech(page: Page) {
  await page.addInitScript(() => {
    const spoken: string[] = [];
    Object.assign(window, { __spoken: spoken });
    const fake = {
      speak(utterance: SpeechSynthesisUtterance) {
        spoken.push(utterance.text);
        setTimeout(
          () => utterance.onend?.(new Event("end") as SpeechSynthesisEvent),
          150,
        );
      },
      cancel() {},
      resume() {},
      getVoices: () => [],
      addEventListener(_type: string, listener: () => void) {
        setTimeout(listener, 0);
      },
      removeEventListener() {},
    };
    if (typeof window.SpeechSynthesisUtterance === "undefined") {
      class FakeUtterance {
        lang = "";
        rate = 1;
        voice: unknown = null;
        onend: ((event: Event) => void) | null = null;
        onerror: ((event: Event) => void) | null = null;
        onboundary: ((event: Event) => void) | null = null;
        constructor(public text: string) {}
      }
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: FakeUtterance,
        configurable: true,
      });
    }
    Object.defineProperty(window, "speechSynthesis", { value: fake, configurable: true });
  });
}
