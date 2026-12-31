import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { ARTICLE_SLUG, mockCommunity, mockSpeech, POST_ID } from "./community-mocks";

const ROUTES = [
  "/onboarding",
  "/home",
  "/board",
  "/komunitas",
  `/komunitas/${POST_ID}`,
  `/komunitas/baca/${ARTICLE_SLUG}`,
  "/komunitas/tulis",
  "/komunitas/saya",
  "/progress",
  "/progress/summary",
  "/settings",
  "/login",
  "/offline",
  "/rhythm/a-minum",
  "/train/tolong-kecil",
  "/therapist",
  "/does-not-exist",
];

const VARIANTS = [
  { name: "light-id", theme: "light", locale: "id", large: false },
  { name: "dark-en-large", theme: "dark", locale: "en", large: true },
] as const;

test.use({ viewport: { width: 390, height: 844 } });

/** Gives the app a profile and two finished sessions so data screens are checked, not empty states. */
async function seedLocalData(page: import("@playwright/test").Page) {
  await page.goto("/home");
  await page.waitForLoadState("networkidle");
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("lantun");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction(["profile", "sessions"], "readwrite");
          const now = Date.now();
          tx.objectStore("profile").put({
            id: "me",
            alias: "Bu Rina",
            birthYear: 1955,
            level: "A",
            mode: "mixed",
            favoriteGenres: ["dangdut"],
            favoriteArtists: [],
            screeningPassed: true,
            onboardedAt: now,
            remotePatientId: null,
            syncedPlan: null,
            updatedAt: now,
          });
          [2, 1].forEach((daysAgo, i) =>
            tx.objectStore("sessions").put({
              id: `seed-${i}`,
              mode: "karaoke",
              level: "A",
              songId: "lagu-pagi",
              phraseId: null,
              mood: "good",
              startedAt: now - daysAgo * 86_400_000,
              endedAt: now - daysAgo * 86_400_000 + 900_000,
              scorePct: 60 + i * 20,
              latencyMs: 0,
              updatedAt: now,
              syncedInsertAt: null,
              syncedAt: null,
            }),
          );
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
  );
}

for (const variant of VARIANTS) {
  test(`accessibility and layout: ${variant.name}`, async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "LANTUN_LOCALE", value: variant.locale, url: baseURL! },
    ]);
    await context.addInitScript(
      ([theme, locale, large]) => {
        localStorage.setItem(
          "lantun-settings",
          JSON.stringify({
            state: {
              theme,
              largeText: large,
              locale,
              tapHand: "left",
              latencyMs: 0,
              guideVolume: null,
            },
            version: 0,
          }),
        );
        localStorage.setItem("theme", String(theme));
      },
      [variant.theme, variant.locale, variant.large] as const,
    );

    await mockSpeech(page);
    await mockCommunity(page);
    await seedLocalData(page);

    for (const route of ROUTES) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("html"), `${route}: text size`).toHaveAttribute(
        "data-text",
        variant.large ? "large" : "normal",
      );

      const state = await page.evaluate(() => ({
        overflow:
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
        dark: document.documentElement.classList.contains("dark"),
        lang: document.documentElement.lang,
        text: document.documentElement.dataset.text,
      }));
      expect(state.overflow, `${route}: horizontal scroll`).toBeLessThanOrEqual(0);
      expect(state.dark, `${route}: theme`).toBe(variant.theme === "dark");
      expect(state.lang, `${route}: language`).toBe(variant.locale);
      expect(state.text, `${route}: text size`).toBe(variant.large ? "large" : "normal");

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      const summary = results.violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
      );
      expect(summary, `${route}: axe violations`).toEqual([]);
    }
  });
}

test.describe("laptop layout", () => {
  test.use({ viewport: { width: 1366, height: 768 }, isMobile: false, hasTouch: false });

  test("uses the left rail and stays accessible without horizontal scroll", async ({
    page,
  }) => {
    await mockSpeech(page);
    await mockCommunity(page);
    await seedLocalData(page);

    for (const route of [
      "/home",
      "/board",
      "/komunitas",
      `/komunitas/${POST_ID}`,
      "/progress",
      "/settings",
      "/onboarding",
    ]) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${route}: horizontal scroll`).toBeLessThanOrEqual(0);

      if (route !== "/onboarding") {
        const nav = page.getByRole("navigation", { name: "Navigasi utama" });
        const box = await nav.boundingBox();
        expect(box?.x ?? 999, `${route}: nav sits in the left rail`).toBeLessThan(400);
        expect(box?.y ?? 0, `${route}: nav is not pinned to the bottom`).toBeLessThan(
          400,
        );
      }

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(
        results.violations.map((v) => v.id),
        `${route}: axe violations`,
      ).toEqual([]);
    }
  });

  test("the side menu collapses to icons, remembers it, and opens again", async ({
    page,
  }) => {
    await mockSpeech(page);
    await mockCommunity(page);
    await seedLocalData(page);
    await page.goto("/home");
    const nav = page.getByRole("navigation", { name: "Navigasi utama" });

    const open = await nav.boundingBox();
    expect(open?.width ?? 0).toBeGreaterThan(150);

    await page.getByRole("button", { name: "Ciutkan menu" }).click();
    await expect(page.getByRole("button", { name: "Lebarkan menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect
      .poll(async () => (await nav.boundingBox())?.width ?? 999)
      .toBeLessThan(120);
    await expect(page.getByRole("link", { name: "Papan Frasa" })).toBeVisible();

    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect
      .poll(async () => (await nav.boundingBox())?.width ?? 999)
      .toBeLessThan(120);

    await page.getByRole("button", { name: "Lebarkan menu" }).click();
    await expect
      .poll(async () => (await nav.boundingBox())?.width ?? 0)
      .toBeGreaterThan(150);
  });
});

test("settings persist after a reload", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("radio", { name: "Gelap" }).click();
  await page.getByRole("radio", { name: "English" }).click();
  await page.getByRole("radio", { name: "Right" }).waitFor();
  await page.getByRole("switch", { name: "Large text" }).click();
  await page.getByRole("radio", { name: "Right" }).click();
  await page.reload();
  await page.waitForLoadState("networkidle");

  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("data-text", "large");
  await expect(page.getByRole("radio", { name: "Right" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});
