import { expect, type Page, test } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/home");
  await page.getByRole("link", { name: "Mulai kenalan" }).click();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByLabel("Nama panggilan").fill("Bu Rina");
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByRole("button", { name: "Dangdut" }).click();
  await page.getByRole("button", { name: "Lanjut" }).click();
  for (const group of await page.getByRole("radiogroup").all()) {
    await group.getByRole("radio", { name: "Ya" }).click();
  }
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByRole("button", { name: "Mulai latihan" }).click();
  await expect(page.getByRole("heading", { name: /Halo, Bu Rina/ })).toBeVisible();
}

async function tapThrough(page: Page, taps: number) {
  const tap = page.getByRole("button", { name: /^Ketuk/ });
  await expect(tap).toBeVisible();
  for (let i = 0; i < taps; i++) {
    await tap.dispatchEvent("pointerdown");
    await page.waitForTimeout(1000);
  }
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`rhythm practice end to end (motion: ${reducedMotion})`, async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === "webkit",
      "Playwright's WebKit build has no Web Audio or microphone",
    );
    await page.emulateMedia({ reducedMotion });
    await onboard(page);

    await page.goto("/rhythm/a-minum");
    await page.getByRole("button", { name: "Tidak ada" }).click();
    await page.getByRole("radio", { name: /^Baik/ }).click();
    await page.getByRole("button", { name: "Mulai" }).click();

    // Step 1: Kiki sings, nothing is scored.
    await page.getByRole("button", { name: "Dengarkan Kiki" }).click();
    await expect(page.getByText("Kiki sedang bernyanyi…")).toBeVisible();

    // Steps 2 and 3: Kiki, then the patient, scored automatically.
    for (let step = 0; step < 2; step++) {
      await page.getByRole("button", { name: "Dengarkan Kiki" }).click();
      await page.getByRole("button", { name: "Giliran saya" }).click();
      await tapThrough(page, 2);
    }

    // Steps 4 and 5: the caregiver rates clarity.
    for (let step = 0; step < 2; step++) {
      await page.getByRole("button", { name: "Giliran saya" }).click();
      await tapThrough(page, 2);
      await expect(
        page.getByRole("heading", { name: "Bagaimana ucapan tadi?" }),
      ).toBeVisible({
        timeout: 15_000,
      });
      await page.getByRole("button", { name: "Jelas", exact: true }).click();
    }

    await expect(
      page.getByRole("heading", { name: "Terima kasih sudah berlatih" }),
    ).toBeVisible();

    const saved = await page.evaluate(
      () =>
        new Promise<{ sessions: number; attempts: number }>((resolve) => {
          const open = indexedDB.open("lantun");
          open.onsuccess = () => {
            const db = open.result;
            const tx = db.transaction(["sessions", "attempts"]);
            const s = tx.objectStore("sessions").count();
            const a = tx.objectStore("attempts").count();
            tx.oncomplete = () => resolve({ sessions: s.result, attempts: a.result });
          };
        }),
    );
    expect(saved.sessions).toBe(1);
    expect(saved.attempts).toBe(4);
  });
}

test("shows the practice journey and lets a locked day be opened by hand", async ({
  page,
}) => {
  await onboard(page);
  await expect(page.getByRole("heading", { name: "Perjalanan latihan" })).toBeVisible();
  await expect(page.getByText("0 dari 3 misi selesai")).toBeVisible();

  await page.getByRole("button", { name: /^Hari 2, belum terbuka/ }).click();
  await expect(page.getByText(/Hari ini belum terbuka/)).toBeVisible();
  await page.getByRole("button", { name: "Buka hari ini" }).click();
  await expect(page.getByRole("button", { name: /^Hari 2, siap dimulai/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Mulai latihan" })).toBeVisible();
});

test("a finished quest session is remembered on the journey", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === "webkit",
    "Playwright's WebKit build has no Web Audio or microphone",
  );
  await onboard(page);

  await page.goto("/rhythm/a-halo?quest=a-d1-q1");
  await page.getByRole("button", { name: "Tidak ada" }).click();
  await page.getByRole("radio", { name: /^Baik/ }).click();
  await page.getByRole("button", { name: "Mulai" }).click();

  await page.getByRole("button", { name: "Dengarkan Kiki" }).click();
  for (let step = 0; step < 2; step++) {
    await page.getByRole("button", { name: "Dengarkan Kiki" }).click();
    await page.getByRole("button", { name: "Giliran saya" }).click();
    await tapThrough(page, 2);
  }
  for (let step = 0; step < 2; step++) {
    await page.getByRole("button", { name: "Giliran saya" }).click();
    await tapThrough(page, 2);
    await expect(
      page.getByRole("heading", { name: "Bagaimana ucapan tadi?" }),
    ).toBeVisible({
      timeout: 15_000,
    });
    await page.getByRole("button", { name: "Jelas", exact: true }).click();
  }

  await expect(page.getByText("Misi selesai. Hasilnya sudah tersimpan.")).toBeVisible();
  await page.getByRole("link", { name: "Ke beranda" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await page.reload();
  await expect(page.getByText("1 dari 3 misi selesai")).toBeVisible();
});

test("explains when sound cannot be played instead of failing silently", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "webkit", "Only the WebKit test build lacks Web Audio");
  await onboard(page);
  await page.goto("/rhythm/a-minum");
  await page.getByRole("button", { name: "Tidak ada" }).click();
  await page.getByRole("radio", { name: /^Baik/ }).click();
  await page.getByRole("button", { name: "Mulai" }).click();
  await page.getByRole("button", { name: "Dengarkan Kiki" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Suara belum bisa diputar" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Dengarkan Kiki" })).toBeVisible();
});

test("a new or worsening symptom stops the session and shows emergency help", async ({
  page,
}) => {
  await onboard(page);
  await page.goto("/rhythm/a-minum");
  await page.getByRole("button", { name: "Ya, ada" }).click();
  await expect(page.getByRole("link", { name: "Hubungi 119 / IGD" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Giliran saya" })).toHaveCount(0);
});
