/* ---------------------------------------------------------------------------
   Motion Commons adapter for plain DOM reveals.

   RamezHany/motion-commons stays whole in `vendor/motion-commons` (MIT, pin
   e933f3270498c875b23775c0d4b1b4b142dda1cb). Its stylesheet defines the
   `--hf-*` reveal contract and its React helpers apply those same names.
   Avante's site is plain DOM, so this small adapter reads the pinned
   stylesheet and returns the CSS custom properties to set on an element.
   No vendor file is copied into MIT source, and no motion setting is lowered.
   --------------------------------------------------------------------------- */

import { readFileSync } from "node:fs";

export const MOTION_COMMONS = Object.freeze({
  repo: "https://github.com/RamezHany/motion-commons",
  pin: "e933f3270498c875b23775c0d4b1b4b142dda1cb",
  licence: "MIT",
  stylesPath: "vendor/motion-commons/packages/motion/src/styles.css",
});

const STYLE_URL = new URL(`../../../${MOTION_COMMONS.stylesPath}`, import.meta.url);
export const REVEAL_VARIANTS = Object.freeze(["up", "down", "left", "right", "scale", "fade", "clip"]);

/** Read the reveal contract from the vendored stylesheet. */
export function motionCommonsTokens(css = readFileSync(STYLE_URL, "utf8")) {
  const ease = /--hf-ease:\s*([^;]+);/.exec(css)?.[1]?.trim();
  if (!ease) throw new Error("motion-commons: stylesheet has no --hf-ease token");
  const durations = [...css.matchAll(/var\(--hf-duration,\s*(\d+)ms\)/g)].map((match) => Number(match[1]));
  if (!durations.length) throw new Error("motion-commons: stylesheet has no --hf-duration defaults");
  const reducedMotionQuery = /@media\s*\((prefers-reduced-motion:\s*reduce)\)/.exec(css)?.[1]?.replace(/\s+/g, " ") ?? "";
  if (!reducedMotionQuery) throw new Error("motion-commons: stylesheet has no reduced-motion block");
  const focusOutline = /outline:\s*([^;]+);/.exec(css)?.[1]?.trim() ?? "";
  return {
    pin: MOTION_COMMONS.pin,
    licence: MOTION_COMMONS.licence,
    ease,
    revealDurationMs: Math.min(...durations),
    imageDurationMs: Math.max(...durations),
    reducedMotionQuery: `(${reducedMotionQuery})`,
    focusOutline,
  };
}

/** CSS custom properties for one reveal, using the vendor's `--hf-*` names. */
export function motionCommonsRevealVars({
  variant = "up",
  distance = 24,
  delay = 0,
  duration = motionCommonsTokens().revealDurationMs,
} = {}) {
  if (!REVEAL_VARIANTS.includes(variant)) throw new Error(`motion-commons: unknown reveal variant ${variant}`);
  if (!Number.isFinite(duration) || duration < 0) throw new Error("motion-commons: duration must be a finite non-negative number");
  if (!Number.isFinite(delay) || delay < 0) throw new Error("motion-commons: delay must be a finite non-negative number");
  const offset = typeof distance === "number" ? `${distance}px` : String(distance);
  return {
    "--hf-delay": `${delay}ms`,
    "--hf-duration": `${duration}ms`,
    "--hf-x": variant === "left" ? offset : variant === "right" ? `-${offset}` : "0px",
    "--hf-y": variant === "up" ? offset : variant === "down" ? `-${offset}` : "0px",
    "--hf-scale": variant === "scale" ? "0.92" : "1",
    "--hf-blur": variant === "fade" ? "6px" : "0px",
  };
}
