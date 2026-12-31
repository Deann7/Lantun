import { expect, test } from "@playwright/test";

test.describe("offline", () => {
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Service worker flow is verified on Chromium",
  );

  test("practice pages keep working without a connection after one visit", async ({
    page,
    context,
  }) => {
    await page.goto("/home");
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      return registration.scope;
    });
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), {
        timeout: 20_000,
      })
      .toBe(true);

    // Wait for the whole precache so a late service worker takeover cannot interrupt navigation.
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            const paths: string[] = [];
            for (const key of await caches.keys()) {
              const cache = await caches.open(key);
              for (const request of await cache.keys())
                paths.push(new URL(request.url).pathname);
            }
            return (
              ["/komunitas", "/progress", "/board", "/offline"].every((p) =>
                paths.includes(p),
              ) && paths.some((p) => p.startsWith("/voice/kiki/"))
            );
          }),
        { timeout: 20_000 },
      )
      .toBe(true);
    await page.waitForLoadState("networkidle");

    // A feed fetched earlier is kept on the device; seed it so the offline view has something to show.
    await page.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const open = indexedDB.open("lantun");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const tx = open.result.transaction("communityFeed", "readwrite");
            tx.objectStore("communityFeed").put({
              id: "a0000000-0000-4000-8000-000000000001",
              section: "cerita",
              title: "Pagi yang pelan di teras",
              body: "Kami duduk di teras setiap pagi.",
              authorAlias: "Keluarga Contoh",
              isSample: true,
              isVerifiedProfessional: false,
              replyCount: 0,
              publishedAt: "2026-01-01T00:00:00Z",
              cachedAt: Date.now(),
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          };
        }),
    );

    await context.setOffline(true);

    await page.goto("/board");
    await expect(
      page.getByRole("heading", { name: "Papan Frasa", level: 1 }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^Minum/ })).toBeVisible();

    const nav = page.getByRole("navigation", { name: "Navigasi utama" });
    await nav.getByRole("link", { name: "Komunitas" }).click();
    await expect(
      page.getByRole("heading", { name: "Komunitas", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Cerita" }).click();
    await expect(page.getByText("Pagi yang pelan di teras").first()).toBeVisible();
    await expect(
      page.getByText("Anda sedang offline. Menampilkan tulisan yang tersimpan."),
    ).toBeVisible();

    await nav.getByRole("link", { name: "Progres" }).click();
    await expect(
      page.getByRole("heading", { name: "Progres Anda", level: 1 }),
    ).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Progres Anda", level: 1 }),
    ).toBeVisible();

    await page.goto("/never-visited-page");
    await expect(
      page.getByRole("heading", { name: "Anda sedang offline" }),
    ).toBeVisible();
  });
});
