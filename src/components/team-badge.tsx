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

export function TeamBadge({
  team,
  size = "md",
  className,
}: {
  team: Team;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const [failedSource, setFailedSource] = useState<string>();
  const src = resolveTeamLogoUrl(team, failedSource);
  const isFallback = src === AVANTE_LOGO_FALLBACK;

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
        unoptimized={src.startsWith("https://")}
        onError={() => setFailedSource(src)}
        className={cn(
          "h-full w-full bg-transparent object-contain",
          isFallback ? "p-1 opacity-70" : "p-1",
        )}
      />
    </span>
  );
}
