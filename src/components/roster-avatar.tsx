"use client";

import { useState } from "react";

import { cn } from "@/lib/cn";

/**
 * A portrait for the VALORANT division.
 *
 * The photo comes from `public/images/avante/`. A missing or unreadable file
 * falls back to a clean monogram rather than a broken image or a blank circle,
 * which is what showed before any portrait had been added.
 */
export function RosterAvatar({
  name,
  photo,
  size = "md",
  className,
}: {
  name: string;
  /** File name under `/images/avante/`, without the directory. */
  photo?: string;
  size?: "md" | "lg";
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const initials =
    name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "AV";

  const frame = cn(
    "shrink-0 overflow-hidden border border-bone/10 bg-ink-3",
    size === "lg" ? "h-10 w-10" : "h-11 w-11",
    className,
  );

  if (!photo || failed) {
    return (
      <span
        aria-hidden
        className={cn(
          frame,
          "flex items-center justify-center font-display font-bold tracking-[-0.02em] text-bone/70",
          size === "lg" ? "text-[12px]" : "text-[13px]",
        )}
      >
        {initials}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/images/avante/${photo}`}
      alt=""
      loading="lazy"
      aria-hidden
      onError={() => setFailed(true)}
      className={cn(frame, "object-cover object-top")}
    />
  );
}
