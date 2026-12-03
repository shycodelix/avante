import { expect, test } from "@playwright/test";

/**
 * Interaction smoke tests for the pieces that only exist after hydration, plus
 * the empty-state contract: a desk with no verified upstream data must say so
 * rather than render seeded filler.
 *
 * Nothing here depends on a specific story slug or fixture, because those now
 * come from upstream sources and may legitimately be absent in CI.
 */

test("home renders the hero, primary nav and skip link", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Skip to content" })).toHaveCount(1);
});

test("no section heading is rendered for a desk with no data", async ({ page }) => {
  await page.goto("/");

  // These sections are driven by upstream sources that are unconfigured in CI.
  // If any of them ever renders with zero items, this fails.
  await expect(page.getByRole("heading", { name: "Dispatches from the desk" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Where we will be next" })).toHaveCount(0);
});

test("newsroom shows the verified-data notice when nothing is published", async ({ page }) => {
  await page.goto("/news");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /No verified stories currently available/ }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Reset the newsroom" })).toBeVisible();
});

test("transfers desk states the gap instead of listing invented moves", async ({ page }) => {
  await page.goto("/transfers");

  const emptyState = page.getByRole("heading", {
    name: /No verified transfer activity to report/,
  });
  const wire = page.getByRole("heading", { name: "The wire" });

  // Either there is a real wire (some environment has a source configured) or
  // the empty state is shown — never an empty headed table.
  await expect(emptyState.or(wire)).toBeVisible();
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

test("teams index renders either rosters or an explicit empty state", async ({ page }) => {
  await page.goto("/teams");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const rosterOrNotice = page.getByRole("heading", {
    name: /No verified rosters currently available|Rosters, as published/,
  });
  await expect(rosterOrNotice.first()).toBeVisible();
});
