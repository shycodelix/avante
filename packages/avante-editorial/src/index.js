/* ---------------------------------------------------------------------------
   @avante/editorial, in one import.

   The tokens are a stylesheet and the primitives are props; this file is the
   list of both, plus the two helpers a page needs to write a token without
   typing its name twice.
   --------------------------------------------------------------------------- */

export { CLASS, PRIMITIVES_CSS, caseCode, ghostTitle, numberedPillar, pad2, parenthetical, workRow } from "./primitives.js";

/** `token("bar")` → `var(--ed-bar)`. The name is the whole contract. */
export const token = (name) => `var(--ed-${name})`;

/** The bar's two heights, as the values a consumer compares against. */
export const BAR_HEIGHT = "var(--ed-bar)";
export const BAR_BLEND = "var(--ed-bar-blend)";

/** The motion durations, so a script and a stylesheet read one set. */
export const DURATION = Object.freeze({
  fast: "var(--ed-dur-fast)",
  base: "var(--ed-dur)",
  slow: "var(--ed-dur-slow)",
});
