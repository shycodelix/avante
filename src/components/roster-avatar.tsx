"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/cn";

/** Tried in order when the entry names a stem without an extension. */
const EXTENSIONS = ["png", "jpg", "jpeg", "webp"] as const;

/**
 * A portrait for the VALORANT division.
 *
 * `photo` is the file's name in `public/images/avante/`, exactly as the desk
 * saved it — `Mowtiii.png` and `Rodz - Aysii.png` keep their capitals and
 * their spaces, because the server's filesystem is case-sensitive and a guessed
 * URL would 404. A name with no extension is tried as png, jpg, jpeg and webp.
 *
 * Anything that does not load falls back to a monogram, never a broken image.
 */
export function RosterAvatar({
  name,
  photo,
  size = "md",
  className,
}: {
  name: string;
  /** File name under `/images/avante/`, with or without its extension. */
  photo?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const initials =
    name.replace(/[^a-zA-Z0-9]/g, "").slice(0, 2).toUpperCase() || "AV";

  const frame = cn(
    "shrink-0 overflow-hidden border border-bone/10 bg-ink-3",
    size === "xl"
      ? "h-16 w-16"
      : size === "lg"
        ? "h-10 w-10"
        : size === "sm"
          ? "h-8 w-8"
          : "h-10 w-10",
    className,
  );

  const hasExtension = Boolean(photo && /\.[a-z0-9]+$/i.test(photo));
  const candidate = photo
    ? hasExtension
      ? attempt === 0
        ? photo
        : undefined
      : `${photo}.${EXTENSIONS[attempt]}`
    : undefined;

  if (!candidate) {
    return (
      <span
        aria-hidden
        className={cn(
          frame,
          "flex items-center justify-center font-display font-bold tracking-[-0.02em] text-bone/70",
          size === "xl"
            ? "text-[15px]"
            : size === "sm"
              ? "text-[10px]"
              : size === "lg"
                ? "text-[12px]"
                : "text-[12px]",
        )}
      >
        {initials}
      </span>
    );
  }

  // Spaces in a file name ("Rodz - Aysii.png") have to be encoded in the URL.
  const src = `/images/avante/${candidate
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;

  const sizes = size === "xl" ? "64px" : size === "sm" ? "32px" : "40px";

  return (
    <span aria-hidden className={cn(frame, "relative block")}>
      <Image
        key={candidate}
        src={src}
        alt=""
        fill
        sizes={sizes}
        onError={() => setAttempt((current) => current + 1)}
        className="object-cover object-top"
      />
    </span>
  );
}
