/* ---------------------------------------------------------------------------
   The reduced-motion guard.

   One question, asked the same way everywhere: may this surface animate? A
   caller that asks `motionAllowed()` and then skips its transitions is correct
   by construction; a caller that asks nothing and animates anyway is the bug
   `scripts/check-motion.mjs` exists to catch.
   --------------------------------------------------------------------------- */

/** The media query, in one place so a test can assert the exact string. */
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** True when the visitor asked for less motion, or when there is no window. */
export function prefersReduced(win = typeof window === "undefined" ? null : window) {
  try {
    return Boolean(win?.matchMedia?.(REDUCED_MOTION_QUERY)?.matches);
  } catch {
    return false;
  }
}

/**
 * May this surface animate? `scale === "none"` is the explicit setting a menu
 * can offer; the media query is the visitor's own answer; either one wins.
 */
export function motionAllowed(scale, win) {
  if (String(scale || "").toLowerCase() === "none") return false;
  return !prefersReduced(win);
}

/**
 * The style a reveal starts from, and the style it settles to. A guard that
 * only removes the transition leaves the element at its start style, invisible
 * and unmoved — so the reduced state is written as the settled state.
 */
export function revealStyles(scale, { distance = 12 } = {}) {
  const allowed = motionAllowed(scale);
  const factor = allowed ? 1 : 0;
  return {
    from: { opacity: 0, transform: `translate3d(0, ${Math.round(distance * factor)}px, 0)` },
    to: { opacity: 1, transform: "translate3d(0, 0, 0)" },
  };
}
