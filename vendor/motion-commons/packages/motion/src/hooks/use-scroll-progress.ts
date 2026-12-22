"use client";

import { useEffect, useState } from "react";
import { clamp } from "../lib/math.js";
import { useReducedMotion } from "./use-reduced-motion.js";

/** Point on the target element used as a scroll progress anchor. */
export type ScrollAnchor = "enter" | "center" | "exit" | "top" | "bottom";

export interface ScrollProgressOptions {
  /** Anchor where progress is 0. Defaults to "enter". */
  start?: ScrollAnchor;
  /** Anchor where progress is 1. Defaults to "exit". */
  end?: ScrollAnchor;
  /** Skip scroll tracking. Defaults to false. */
  disabled?: boolean;
  /** Progress reported when reduced motion is active. Defaults to 1 (final pose). */
  finalProgress?: number;
}

function anchorLine(anchor: ScrollAnchor, rect: DOMRect, viewportHeight: number): number {
  switch (anchor) {
    case "enter":
      return viewportHeight;
    case "center":
      return viewportHeight / 2 - rect.height / 2;
    case "exit":
      return -rect.height;
    case "top":
      return 0;
    case "bottom":
      return viewportHeight - rect.height;
  }
}

function measure(element: HTMLElement, start: ScrollAnchor, end: ScrollAnchor): number {
  const rect = element.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const from = anchorLine(start, rect, viewportHeight);
  const to = anchorLine(end, rect, viewportHeight);
  const span = from - to;

  if (span <= 0) return 0;
  return clamp((from - rect.top) / span);
}

/** Tracks an element's travel through the viewport, from 0 to 1. Safe during SSR. */
export function useScrollProgress<T extends HTMLElement = HTMLDivElement>(
  options: ScrollProgressOptions = {},
): { ref: (node: T | null) => void; progress: number; reduced: boolean } {
  const {
    start = "enter",
    end = "exit",
    disabled = false,
    finalProgress = 1,
  } = options;
  const reduced = useReducedMotion();
  const [element, setElement] = useState<T | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // #610: under reduced motion the pin collapses to a static section. Stop
    // listening and report the final pose so no stage stays hidden at 0.
    if (!element || disabled || reduced) {
      setProgress(reduced ? clamp(finalProgress) : 0);
      return;
    }

    let frame = 0;
    let last = Number.NaN;

    const update = () => {
      frame = 0;
      const next = measure(element, start, end);
      if (!Number.isFinite(next) || Math.abs(next - last) < 0.0005) return;
      last = next;
      setProgress(next);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    observer?.observe(element);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [element, start, end, disabled, reduced, finalProgress]);

  return { ref: setElement, progress, reduced };
}
