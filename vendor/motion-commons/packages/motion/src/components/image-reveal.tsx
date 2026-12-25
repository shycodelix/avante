"use client";

import type { CSSProperties, ReactNode } from "react";
import { useInView } from "../hooks/use-in-view.js";
import { useReducedMotion } from "../hooks/use-reduced-motion.js";
import {
  useScrollProgress,
  type ScrollAnchor,
} from "../hooks/use-scroll-progress.js";
import { clipInset, type ClipDirection } from "../lib/effects.js";

export interface ImageRevealProps {
  children: ReactNode;
  /** Edge that stays fixed while the image is uncovered. Defaults to "up". */
  direction?: ClipDirection;
  /** Animate on entry or scrub with the scroll position. Defaults to "inView". */
  mode?: "inView" | "scroll";
  duration?: number;
  delay?: number;
  start?: ScrollAnchor;
  end?: ScrollAnchor;
  className?: string;
  style?: CSSProperties;
}

/**
 * Uncovers an image with a moving clip edge.
 *
 * The IntersectionObserver target is the unclipped outer `.hf-image` shell.
 * Clip-path lives on the inner `.hf-image__clip` so Chromium can still report
 * intersection while the art is visually hidden.
 */
export function ImageReveal({
  children,
  direction = "up",
  mode = "inView",
  duration = 900,
  delay = 0,
  start,
  end,
  className,
  style,
}: ImageRevealProps) {
  const { ref: viewRef, inView } = useInView<HTMLDivElement>({ threshold: 0 });
  const { ref: scrollRef, progress } = useScrollProgress<HTMLDivElement>({
    start,
    end,
  });
  const reduced = useReducedMotion();
  const scrollMode = mode === "scroll" && !reduced;
  const ref = scrollMode ? scrollRef : viewRef;
  const localProgress = scrollMode ? progress : inView || reduced ? 1 : 0;
  const visible = reduced || inView || scrollMode;

  return (
    <div
      ref={ref}
      className={["hf-image", className].filter(Boolean).join(" ")}
      data-state={visible ? "visible" : "hidden"}
      data-scroll={scrollMode ? "true" : undefined}
      style={
        {
          ...style,
          "--hf-duration": `${duration}ms`,
          "--hf-delay": `${delay}ms`,
          "--hf-clip-hidden": clipInset(direction, 0),
          "--hf-clip-visible": clipInset(direction, 1),
          "--hf-image-scale": scrollMode ? 1 + (1 - progress) * 0.08 : undefined,
        } as CSSProperties
      }
    >
      <div
        className="hf-image__clip"
        inert={!visible || undefined}
        aria-hidden={!visible || undefined}
        style={
          scrollMode
            ? ({ clipPath: clipInset(direction, localProgress) } as CSSProperties)
            : undefined
        }
      >
        <div className="hf-image__inner">{children}</div>
      </div>
    </div>
  );
}
