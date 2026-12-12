/* ---------------------------------------------------------------------------
   The cursor follower, and the route transition.

   Two primitives the reference does not have — it has no cursor preview and no
   route transition (navigation is full page loads) — written to the reference's
   own numbers so a surface that absorbs the look does not invent a second
   timing: the follower settles on the 200 ms spring, the route rises and
   fades on the 400 ms intro duration. Both pass through the reduced-motion
   guard first; under it the follower does not exist and the route is a cut.

   The follower is `transform` only: it follows with a lerp on the caller's
   rAF (or GSAP's ticker), never a layout property, and it is off on touch and
   under reduced motion, because a blurred preview following a finger is noise.
   --------------------------------------------------------------------------- */

import { useEffect, useRef } from "react";
import { factorsFor } from "./budget.js";
import { motionAllowed } from "./guard.js";
import { staggerDelay } from "./reveal.js";
import { REFERENCE_DURATIONS, REFERENCE_EASE } from "./easing.js";

/**
 * The cursor-following preview, as a hook: returns a ref to attach to the box
 * and a `track(node)` to point at the hovered row. The box holds one child per
 * row the caller registers; `show(index)` swaps which one is visible. A caller
 * with images puts an `<img>` per row; the follower itself moves nothing but
 * its own transform.
 */
export function useCursorFollower({ scale = "balanced", ease = 0.18 } = {}) {
  const box = useRef(null);
  const state = useRef({ x: -1000, y: -1000, tx: -1000, ty: -1000, raf: 0, on: false });

  useEffect(() => {
    if (!motionAllowed(scale)) return undefined;
    if (typeof window === "undefined") return undefined;
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return undefined;
    const s = state.current;
    const step = () => {
      s.x += (s.tx - s.x) * ease;
      s.y += (s.ty - s.y) * ease;
      if (box.current) {
        box.current.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
      }
      s.raf = requestAnimationFrame(step);
    };
    const move = (event) => {
      s.tx = event.clientX;
      s.ty = event.clientY;
    };
    window.addEventListener("pointermove", move, { passive: true });
    s.raf = requestAnimationFrame(step);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(s.raf);
    };
  }, [scale, ease]);

  return {
    ref: box,
    /** Show the `index`-th preview child, or hide the box with -1. */
    show(index) {
      const el = box.current;
      if (!el) return;
      el.dataset.shown = index >= 0 ? "yes" : "no";
      el.querySelectorAll("[data-follow-cell]").forEach((cell, i) => {
        cell.dataset.active = i === index ? "yes" : "no";
      });
    },
  };
}

/**
 * The route transition's timing, from the tokens: a 400 ms fade and rise at the
 * reference's intro duration, scaled by the surface's motion scale. `none`
 * (and reduced motion, through the guard) is a cut — duration 0.
 */
export function routeTransition({ scale = "balanced", distance = 12 } = {}) {
  const allowed = motionAllowed(scale);
  const factor = factorsFor(scale);
  if (!allowed) return { duration: 0, distance: 0, easing: "linear" };
  return {
    duration: Math.round(REFERENCE_DURATIONS.base * factor.duration),
    distance: Math.round(distance * factor.distance),
    easing: REFERENCE_EASE.out,
  };
}

/** The stagger for a group of route-transition children, on the same step. */
export function routeDelay(index, { scale = "balanced", step = 55 } = {}) {
  return staggerDelay(index, { step, scale });
}

/**
 * The shared element between a work row and its case page, as one name and one
 * style: give the row's name and the case's `h1` the same `viewTransitionName`
 * (`case-<slug>`), and a browser with View Transitions travels the title across
 * the navigation instead of dissolving it. No support, reduced motion, or
 * scale `none` and nothing happens — the route fade-and-rise above is the
 * fallback, so the move is never required to read correctly.
 */
export function sharedTitle(slug) {
  const name = `case-${String(slug || "")}`.trim();
  return { viewTransitionName: name === "case-" ? undefined : name };
}

/** The stylesheet for both. Tokens only; the reduced block settles instead of hiding. */
export const FOLLOWER_CSS = `
.follow-box {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 40;
  width: 320px;
  aspect-ratio: 16 / 10;
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--ed-dur-fast, 200ms) var(--ed-ease, cubic-bezier(0.25, 0.1, 0.35, 1));
  will-change: transform, opacity;
}
.follow-box[data-shown="yes"] { opacity: 1; }
.follow-cell {
  position: absolute;
  inset: 0;
  opacity: 0;
  overflow: hidden;
  transition: opacity var(--ed-dur-fast, 200ms) var(--ed-ease, cubic-bezier(0.25, 0.1, 0.35, 1));
}
.follow-cell[data-active="yes"] { opacity: 1; }
.follow-cell img,
.follow-cell video {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.route-enter {
  animation: av-route-in var(--route-dur, 400ms) var(--ed-ease, cubic-bezier(0.25, 0.1, 0.35, 1)) both;
}
::view-transition-group(*.case-title) {
  animation-duration: var(--route-dur, 400ms);
  animation-timing-function: var(--ed-ease, cubic-bezier(0.25, 0.1, 0.35, 1));
}
@keyframes av-route-in {
  from { opacity: 0; transform: translate3d(0, var(--route-rise, 12px), 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@media (prefers-reduced-motion: reduce) {
  .follow-box { display: none; }
  .route-enter { animation: none; }
  ::view-transition-group(*) { animation-duration: 0s; }
  ::view-transition-old(*),
  ::view-transition-new(*) { animation: none; }
}
@media (hover: none), (pointer: coarse) {
  .follow-box { display: none; }
}
`;
