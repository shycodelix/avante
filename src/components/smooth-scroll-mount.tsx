"use client";

import dynamic from "next/dynamic";

/**
 * Defers Lenis + GSAP's scroll wiring to a separate chunk.
 *
 * They are scroll behaviour, not first paint: nothing on screen depends on them,
 * and paying ~150 kB of shared JS on every route (including article pages that
 * never animate) was the single largest first-load cost. The page scrolls
 * natively until the chunk lands, then Lenis takes over from the current offset.
 */
const SmoothScroll = dynamic(
  () => import("@/components/smooth-scroll").then((mod) => mod.SmoothScroll),
  { ssr: false },
);

export function SmoothScrollMount() {
  return <SmoothScroll />;
}
