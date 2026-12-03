import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Accessibility scan with a real browser.
 *
 * Unlike `scripts/audit-a11y.mjs`, this evaluates computed styles, so it catches
 * what HTML alone cannot: contrast, focus visibility, and ARIA that only becomes
 * invalid once the DOM is live.
 */
const PAGES = [
  { path: "/", name: "home" },
  { path: "/news", name: "newsroom" },
  { path: "/news/avante-force-game-five-in-invitational-final", name: "story" },
  { path: "/matches", name: "matches" },
  { path: "/cosplay", name: "cosplay" },
];

for (const page of PAGES) {
  test(`axe: ${page.name} has no WCAG A/AA violations`, async ({ page: browserPage }) => {
    await browserPage.goto(page.path);
    // Let the entry animations settle so contrast is measured on final colours.
    await browserPage.waitForTimeout(400);

    const results = await new AxeBuilder({ page: browserPage })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      // The footer wordmark is a 19vw logotype at 5.5% opacity, marked
      // aria-hidden and carrying no information. WCAG 1.4.3 exempts logotypes
      // and purely decorative text, so it is the one element excluded rather
      // than lightened into a different design.
      .exclude("[data-decorative-wordmark]")
      .analyze();

    const summary = results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(" ")).slice(0, 6),
    }));

    expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
  });
}
