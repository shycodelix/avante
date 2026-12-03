import { expect, test } from "@playwright/test";

/**
 * Interaction smoke tests for the pieces that only exist after hydration:
 * the command palette, the mobile menu's focus behaviour, URL-driven hub
 * filters and the cosplay lightbox.
 */

test("home renders the hero, primary nav and skip link", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Skip to content" })).toHaveCount(1);
});

test("command palette opens, searches and closes on Escape", async ({ page }) => {
  await page.goto("/");
  // The palette is a lazily imported chunk, so the shortcut only exists once
  // that chunk has loaded; wait for the network to settle before typing.
  await page.waitForLoadState("networkidle");

  // `/` is the second documented shortcut; browsers reserve Ctrl/Cmd+K for
  // their own address bar, so it cannot be exercised reliably from a page.
  const dialog = page.getByRole("dialog", { name: "Search Avante Esports" });
  await expect(async () => {
    await page.keyboard.press("/");
    await expect(dialog).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });

  const input = page.getByRole("textbox", { name: "Search query" });
  await input.fill("valorant");
  await expect(page.getByRole("option").first()).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("command palette opens from the header button", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Search the site" }).click();
  await expect(
    page.getByRole("dialog", { name: "Search Avante Esports" }),
  ).toBeVisible();
});

test.describe("mobile menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens, then Escape closes it and returns focus to the toggle", async ({ page }) => {
    await page.goto("/");

    const toggle = page.getByRole("button", { name: "Menu" });
    await toggle.click();

    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(toggle).toBeFocused();
  });

  test("Tab stays inside the open menu", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();

    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog).toBeVisible();

    // Focus starts on the first control; tabbing past the last one must wrap.
    for (let index = 0; index < 25; index += 1) {
      await page.keyboard.press("Tab");
      const inside = await page.evaluate(() => {
        const panel = document.querySelector('[role="dialog"][aria-label="Menu"]');
        return Boolean(panel && panel.contains(document.activeElement));
      });
      expect(inside).toBe(true);
    }
  });
});

test("newsroom filter updates the URL and keeps the view consistent", async ({ page }) => {
  await page.goto("/news");

  await page.getByRole("link", { name: "Leaks", exact: true }).click();
  await expect(page).toHaveURL(/category=leaks/);
  await expect(page.getByText("Active", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /Section: Leaks/ })).toBeVisible();

  await page.getByRole("link", { name: /Clear all/ }).click();
  await expect(page).not.toHaveURL(/category=leaks/);
});

test("story page shows byline, body and related stories", async ({ page }) => {
  await page.goto("/news/avante-force-game-five-in-invitational-final");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Avante");
  await expect(page.getByText("min read").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Keep reading" })).toBeVisible();
});

test("cosplay gallery opens the lightbox and closes it", async ({ page }) => {
  await page.goto("/cosplay");

  await page.getByRole("button", { name: /^Open / }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});
