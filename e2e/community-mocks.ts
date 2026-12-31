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

export async function mockCommunity(page: Page) {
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
