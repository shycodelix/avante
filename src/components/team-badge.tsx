"use client";

import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/cn";
import { AVANTE_LOGO_FALLBACK, resolveTeamLogoUrl } from "@/lib/team-logos";
import type { Team } from "@/lib/types";

const SIZES = {
  sm: "h-6 w-6",
  md: "h-8 w-8",
  lg: "h-10 w-10",
} as const;

/**
 * The rendered width of each size, so the optimizer sends a 24–40px crest
 * instead of the full 1080px source. Without it every crest in every table
 * and grid downloaded the intrinsic size the badge never renders at.
 */
const RENDERED_SIZES = {
  sm: "24px",
  md: "32px",
  lg: "40px",
} as const;

/** Below this mean luminance a crest disappears into the dark card. */
const DARK_CREST_LUMINANCE = 0.34;

/**
 * One luminance verdict per crest URL, remembered across mounts: a standings
 * table or a directory grid renders the same crest many times, and each one
 * would otherwise draw a canvas and read it back again.
 */
const lightenedBySrc = new Map<string, boolean>();

export function TeamBadge({
  team,
  size = "md",
  className,
}: {
  team: Team;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  // Every source that failed, so the chain steps down past all of them: a
  // single "last failed" URL made the badge oscillate between the two broken
  // sources and never reach the Avante mark.
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const [lightened, setLightened] = useState(
    () => lightenedBySrc.get(resolveTeamLogoUrl(team)) ?? false,
  );
  const src = resolveTeamLogoUrl(team, failedSources);
  const isFallback = src === AVANTE_LOGO_FALLBACK;

  /**
   * Transpose a dark crest to its light variant.
   *
   * A near-black crest on a #0a0c0d card is invisible, so the mean luminance
   * is sampled from the rendered logo and a dark one is inverted to a light
   * variant. A provider CDN that does not send CORS headers taints the canvas;
   * sampling then throws and the crest is left exactly as it was served, rather
   * than inverted on a guess.
   */
  function adaptDarkCrest(image: HTMLImageElement) {
    const remembered = lightenedBySrc.get(src);
    if (remembered !== undefined) {
      setLightened(remembered);
      return;
    }

    try {
      const canvas = document.createElement("canvas");
      canvas.width = 16;
      canvas.height = 16;
      const context = canvas.getContext("2d");
      if (!context) return;

      context.drawImage(image, 0, 0, 16, 16);
      const { data } = context.getImageData(0, 0, 16, 16);

      let total = 0;
      let counted = 0;
      for (let index = 0; index < data.length; index += 4) {
        if ((data[index + 3] ?? 0) < 24) continue;
        total +=
          0.2126 * (data[index] ?? 0) +
          0.7152 * (data[index + 1] ?? 0) +
          0.0722 * (data[index + 2] ?? 0);
        counted += 1;
      }

      if (counted === 0) return;
      const dark = total / counted / 255 < DARK_CREST_LUMINANCE;
      lightenedBySrc.set(src, dark);
      setLightened(dark);
    } catch {
      // Cross-origin crest: the canvas is tainted, so leave it as served.
    }
  }

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden border border-bone/10 bg-ink-3",
        SIZES[size],
        className,
      )}
    >
      <Image
        src={src}
        alt=""
        width={1080}
        height={1080}
        sizes={RENDERED_SIZES[size]}
        unoptimized={src.startsWith("https://")}
        onLoad={(event) => adaptDarkCrest(event.currentTarget)}
        onError={() =>
          setFailedSources((sources) => (sources.includes(src) ? sources : [...sources, src]))
        }
        style={
          lightened
            ? { filter: "invert(1) hue-rotate(180deg) brightness(1.12)" }
            : undefined
        }
        className={cn(
          "h-full w-full bg-transparent object-contain",
          isFallback ? "p-1 opacity-70" : "p-1",
        )}
      />
    </span>
  );
}
