import { expect, test } from "@playwright/test";

/**
 * Esports surface smoke test.
 *
 * Skipped by default: it needs a running server whose aggregation path can reach
 * a provider, and CI has no provider token. Enable it deliberately against a
 * preview with `E2E_ESPORTS=1 npm run test:e2e`.
 *
 * It asserts the empty-state contract rather than a fixture count, because a
 * snapshot with no verified data must say so — never render seeded filler.
 */

test.skip(
  !process.env.E2E_ESPORTS,
  "requires a running server with aggregation access; set E2E_ESPORTS=1",
);

test("match board states freshness or an honest empty state", async ({ page }) => {
  await page.goto("/matches");

  const empty = page.getByText(/No verified fixtures currently available/i);
  const synced = page.getByText(/Synced /i);

  await expect(empty.or(synced).first()).toBeVisible();
});

test("standings never present a table without a circuit", async ({ page }) => {
  await page.goto("/leagues");

  const empty = page.getByText(/No verified standings currently available/i);
  const standings = page.getByRole("heading", { name: "Standings" });

  await expect(empty.or(standings).first()).toBeVisible();
});
