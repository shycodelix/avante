"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/cn";

/**
 * A portrait read from a public source page.
 *
 * `src` is either an absolute image URL from the source or a `public/` path for
 * the desk's own assets. Either is drawn as a plain 1:1 tile; anything that
 * fails to load falls back to the monogram, so a blocked image host degrades a
 * card instead of leaving a hole in the roster.
 */
export function PlayerPortrait({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  const initials =
    name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "AV";

  const frame = cn(
    "shrink-0 overflow-hidden border border-bone/10 bg-ink-3",
    size === "lg" ? "h-14 w-14" : size === "sm" ? "h-8 w-8" : "h-10 w-10",
    className,
  );

  if (!src || failed) {
    return (
      <span
        aria-hidden
        className={cn(
          frame,
          "flex items-center justify-center font-display font-bold tracking-[-0.02em] text-bone/70",
          size === "lg" ? "text-[14px]" : size === "sm" ? "text-[10px]" : "text-[11px]",
        )}
      >
        {initials}
      </span>
    );
  }

  const remote = /^https?:\/\//.test(src);

  return (
    <span aria-hidden className={cn(frame, "relative block")}>
      <Image
        src={src}
        alt=""
        width={112}
        height={112}
        // The tile renders at its own size, not the source's 112px width.
        sizes={size === "lg" ? "56px" : size === "sm" ? "32px" : "40px"}
        // A source CDN is not in `remotePatterns`, and proxying a portrait we
        // did not choose is not worth an image-optimizer round trip.
        unoptimized={remote}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover object-top"
      />
    </span>
  );
}
