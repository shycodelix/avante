"use client";

import { useState } from "react";

import { flagUrl, normalizeCountry } from "@/lib/esports/countries";
import { cn } from "@/lib/cn";

/**
 * Country flag.
 *
 * Accepts anything an upstream might print — `PH`, `ph`, `PHL`, `Philippines`,
 * `🇵🇭`, `Korea`, `International` — and renders a real flag image. When the code
 * is unrecognised, or the CDN fails, it renders a neutral globe instead of a
 * broken image or a bare country code.
 *
 * Flags are decorative duplicates of the adjacent label in most layouts, so the
 * accessible name is on `title`/`aria-label` and the image alt is empty; a
 * screen reader hears "Philippines" once, not twice.
 */
export function CountryFlag({
  country,
  size = 20,
  className,
  eager = false,
}: {
  country?: string | null;
  size?: 16 | 20 | 24;
  className?: string;
  eager?: boolean;
}) {
  const normalized = normalizeCountry(country);
  const [failed, setFailed] = useState(false);

  const width = size;
  const height = Math.round(size * 0.75);
  const frame = cn(
    "inline-block shrink-0 border border-bone/25 bg-ink-3 object-cover",
    className,
  );

  if (!normalized || failed) {
    return (
      <span
        role="img"
        aria-label={normalized ? `${normalized.label} flag unavailable` : "Country unknown"}
        title={normalized?.label ?? "Country unknown"}
        className={cn(
          "inline-flex shrink-0 items-center justify-center border border-bone/20 bg-ink-3 text-bone/50",
          className,
        )}
        style={{ width, height }}
      >
        <GlobeIcon />
      </span>
    );
  }

  return (
    // Flags come from a CDN at a fixed 20/40px width; next/image would add a
    // proxy hop per flag for no gain.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={flagUrl(normalized.iso2, width <= 20 ? 20 : 40)}
      alt=""
      title={normalized.label}
      aria-label={normalized.label}
      width={width}
      height={height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={frame}
    />
  );
}

function GlobeIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="10"
      height="10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden
    >
      <circle cx="8" cy="8" r="6" />
      <path d="M2 8h12M8 2c2 2.2 2 9.8 0 12M8 2c-2 2.2-2 9.8 0 12" />
    </svg>
  );
}
