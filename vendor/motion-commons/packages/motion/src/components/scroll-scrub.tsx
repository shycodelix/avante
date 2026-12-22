"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  useScrollProgress,
  type ScrollAnchor,
} from "../hooks/use-scroll-progress.js";

export interface ScrollScrubProps {
  /** Receives progress from 0 to 1 and whether reduced motion is active. */
  children: (progress: number, reduced: boolean) => ReactNode;
  start?: ScrollAnchor;
  end?: ScrollAnchor;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Headless wrapper that maps viewport travel to a render prop and a CSS variable. */
export function ScrollScrub({
  children,
  start,
  end,
  disabled,
  className,
  style,
}: ScrollScrubProps) {
  const { ref, progress, reduced } = useScrollProgress<HTMLDivElement>({
    start,
    end,
    disabled,
  });

  return (
    <div
      ref={ref}
      className={className}
      data-reduced={reduced ? "true" : undefined}
      style={{ ...style, "--hf-progress": progress } as CSSProperties}
    >
      {children(progress, reduced)}
    </div>
  );
}
