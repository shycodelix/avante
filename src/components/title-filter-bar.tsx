"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { cn } from "@/lib/cn";
import type { TitleId } from "@/lib/types";

/**
 * The global game filter.
 *
 * Pills are links, not buttons: filtering stays a navigation, so it works before
 * hydration, survives a share, and cannot drift out of sync with the address
 * bar. On a route that does not filter by title the pills send you to the
 * newsroom with the filter applied, which is the useful version of "show me
 * VALORANT".
 */

interface Pill {
  value: TitleId | "all";
  label: string;
}

const PILLS: Pill[] = [
  { value: "all", label: "All" },
  { value: "valorant", label: "VALORANT" },
  { value: "league-of-legends", label: "League of Legends" },
  { value: "dota-2", label: "Dota 2" },
  { value: "cs2", label: "CS2" },
  { value: "mobile-legends", label: "Mobile Legends" },
  { value: "rocket-league", label: "Rocket League" },
];

/** Routes on which `?title=` is a real filter. */
const FILTERABLE = new Set([
  "/news",
  "/matches",
  "/tournaments",
  "/transfers",
  "/stats",
]);

const SHELL = "border-b border-bone/10 bg-ink/95 backdrop-blur-sm";

function PillLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "shrink-0 whitespace-nowrap border px-2.5 py-1 text-[11px] leading-4 transition-colors",
        active
          ? "border-bone bg-bone text-ink"
          : "border-bone/15 text-bone/55 hover:border-bone/40 hover:text-bone",
      )}
    >
      {label}
    </Link>
  );
}

/**
 * Suspense fallback. Same height and same pills with no active state, so the
 * strip settles into place instead of reflowing when the reader hydrates.
 */
export function TitleFilterBarFallback() {
  return (
    <div className={SHELL}>
      <div className="wrap flex h-11 items-center gap-2">
        <span className="hidden shrink-0 text-[10px] text-bone/30 sm:block">Title</span>
        <div className="hide-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {PILLS.map((pill) => (
            <PillLink
              key={pill.value}
              href={pill.value === "all" ? "/news" : `/news?title=${pill.value}`}
              label={pill.label}
              active={false}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function TitleFilterBar() {
  const pathname = usePathname() || "/";
  const params = useSearchParams();

  const active = params?.get("title") ?? "all";
  const query = params?.get("q") ?? "";
  const basePath = FILTERABLE.has(pathname) ? pathname : "/news";

  const hrefFor = (value: string): string => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    if (value !== "all") next.set("title", value);
    const search = next.toString();
    return search ? `${basePath}?${search}` : basePath;
  };

  return (
    <div className={SHELL}>
      <div className="wrap flex h-11 items-center gap-2">
        <span className="hidden shrink-0 text-[10px] text-bone/30 sm:block">Title</span>
        <div className="hide-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {PILLS.map((pill) => (
            <PillLink
              key={pill.value}
              href={hrefFor(pill.value)}
              label={pill.label}
              active={pill.value === active}
            />
          ))}
        </div>
        <span className="hidden shrink-0 text-[10px] text-bone/25 lg:block">
          {FILTERABLE.has(pathname) ? "Filters this desk" : "Opens the newsroom"}
        </span>
      </div>
    </div>
  );
}
