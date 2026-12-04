"use client";

import dynamic from "next/dynamic";

/**
 * Lenis and GSAP are wanted on every route, but not on first paint.
 *
 * Loading the scroller through a dynamic import takes Lenis, GSAP and
 * ScrollTrigger out of the shared initial chunk; the module arrives a moment
 * after hydration, which is before a reader can scroll far enough to notice.
 * Behaviour is unchanged — `smooth-scroll.tsx` still owns the one instance.
 */
export const SmoothScrollLoader = dynamic(
  () => import("./smooth-scroll").then((module) => module.SmoothScroll),
  { ssr: false },
);
