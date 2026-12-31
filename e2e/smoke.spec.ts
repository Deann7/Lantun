import { expect, test } from "@playwright/test";

test("opens /home with the safety button and bottom navigation", async ({ page }) => {
  await page.goto("/home");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Bantuan" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Papan Frasa" })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
