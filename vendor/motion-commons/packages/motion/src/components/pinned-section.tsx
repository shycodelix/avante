"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  useScrollProgress,
  type ScrollAnchor,
} from "../hooks/use-scroll-progress.js";

export interface PinnedSectionProps {
  /** Receives progress from 0 to 1 and whether reduced motion is active. */
  children: ReactNode | ((progress: number, reduced: boolean) => ReactNode);
  /** Extra scroll distance after the first viewport. Defaults to "100vh". */
  length?: string | number;
  start?: ScrollAnchor;
  end?: ScrollAnchor;
  className?: string;
  stageClassName?: string;
  style?: CSSProperties;
}

/** Holds a full-viewport stage in place while the page scrolls past it. */
export function PinnedSection({
  children,
  length = "100vh",
  start = "top",
  end = "bottom",
  className,
  stageClassName,
  style,
}: PinnedSectionProps) {
  const { ref, progress, reduced } = useScrollProgress<HTMLDivElement>({ start, end });
  const lengthValue = typeof length === "number" ? `${length}px` : length;
  const content =
    typeof children === "function" ? children(progress, reduced) : children;

  return (
    <div
      ref={ref}
      className={["hf-pin", className].filter(Boolean).join(" ")}
      data-reduced={reduced ? "true" : undefined}
      style={
        {
          ...style,
          "--hf-pin-length": lengthValue,
          "--hf-progress": progress,
        } as CSSProperties
      }
    >
      <div
        className={["hf-pin__stage", stageClassName].filter(Boolean).join(" ")}
      >
        {content}
      </div>
    </div>
  );
}
