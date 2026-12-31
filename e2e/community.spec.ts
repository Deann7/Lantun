import { expect, type Page, test } from "@playwright/test";

import { mockCommunity, mockSpeech } from "./community-mocks";

const spokenText = (page: Page) =>
  page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);

test.describe("komunitas", () => {
  test.beforeEach(async ({ page }) => {
    await mockSpeech(page);
    await mockCommunity(page);
  });

  test("anon reads and listens to a sample post without logging in", async ({ page }) => {
    await page.goto("/komunitas");
    await expect(
      page.getByRole("heading", { name: "Komunitas", level: 1 }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Cerita" }).click();
    await expect(page.getByText("Contoh", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Konten komunitas bukan pengganti saran dokter atau terapis."),
    ).toBeVisible();

    const listen = page.getByRole("button", { name: /Dengarkan Pagi yang pelan/ });
    await expect(listen).toBeVisible();
    await listen.click();
    await expect(page.getByRole("button", { name: "Berhenti" })).toBeVisible();
    await expect.poll(() => spokenText(page)).toContain("Pagi yang pelan di teras.");

    await page.getByRole("link", { name: "Pagi yang pelan di teras" }).click();
    await expect(
      page.getByRole("heading", { name: "Pagi yang pelan di teras", level: 1 }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Putar" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Memutar kalimat" }),
    ).toBeVisible();
    await expect(page.locator("[data-active='true']")).toHaveCount(1);
    await page.getByRole("button", { name: "Jeda" }).click();
    await expect(page.getByRole("button", { name: "Lanjutkan" })).toBeVisible();
  });

  test("anon sees a login prompt on the write page", async ({ page }) => {
    await page.goto("/komunitas/tulis");
    await expect(
      page.getByText("Untuk menulis, membalas, atau melaporkan, Anda perlu masuk."),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Masuk" })).toHaveAttribute(
      "href",
      /\/login\?next=%2Fkomunitas%2Ftulis/,
    );
    await expect(page.getByRole("link", { name: "Kembali membaca" })).toBeVisible();
  });

  test("tabs switch with the keyboard and show the family label", async ({ page }) => {
    await page.goto("/komunitas");
    const stories = page.getByRole("tab", { name: "Cerita" });
    const knowledge = page.getByRole("tab", { name: "Berbagi Ilmu" });
    await stories.click();
    await expect(stories).toHaveAttribute("aria-selected", "true");

    await stories.focus();
    await page.keyboard.press("ArrowRight");
    await expect(knowledge).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Pengalaman keluarga, bukan saran medis")).toBeVisible();
    await expect(page.getByText("Memberi waktu untuk menjawab")).toBeVisible();

    await page.keyboard.press("ArrowLeft");
    await expect(stories).toHaveAttribute("aria-selected", "true");
  });

  test("the library opens first, can be searched and filtered, and opens an article", async ({
    page,
  }) => {
    await page.goto("/komunitas");
    await expect(page.getByRole("tab", { name: "Pustaka" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByText("2 konten")).toBeVisible();

    await page.getByPlaceholder("Cari judul, topik, atau kata…").fill("sabar");
    await expect(page.getByText("1 konten")).toBeVisible();
    await expect(page.getByRole("link", { name: /Memberi waktu untuk menjawab/ })).toBeVisible();

    await page.getByPlaceholder("Cari judul, topik, atau kata…").fill("tidak ada");
    await expect(page.getByText("Tidak ada konten yang cocok.")).toBeVisible();
    await page.getByRole("button", { name: "Hapus pencarian dan filter" }).click();
    await expect(page.getByText("2 konten")).toBeVisible();

    await page.getByRole("radio", { name: "Tips" }).click();
    await expect(page.getByText("1 konten")).toBeVisible();
    await page.getByRole("radio", { name: "Semua", exact: true }).click();

    const category = page.getByRole("button", { name: /^Kategori/ });
    await expect(category).toHaveAttribute("aria-expanded", "false");
    await category.click();
    await expect(category).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("radio", { name: "Latihan di Rumah" }).click();
    await expect(page.getByText("1 konten")).toBeVisible();

    await page.getByRole("link", { name: /Cara berlatih di rumah/ }).click();
    await expect(
      page.getByRole("heading", { name: "Cara berlatih di rumah", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("Puji usaha, bukan hasilnya.")).toBeVisible();
    await expect(page.getByText(/belum ditinjau tenaga kesehatan/).first()).toBeVisible();
    await expect(
      page.getByText("Konten komunitas bukan pengganti saran dokter atau terapis."),
    ).toBeVisible();
  });

  test("the old Pojok Cerita address redirects", async ({ page }) => {
    await page.goto("/pojok-cerita");
    await expect(page).toHaveURL(/\/komunitas$/);
  });
});
