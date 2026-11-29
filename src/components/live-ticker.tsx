"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { teamById, titleById } from "@/data/catalogue";
import { cn } from "@/lib/cn";
import type { BoardMatch, LiveBoard } from "@/lib/esports/types";
import { formatCountdown, formatTime } from "@/lib/format";

/**
 * The strip under the header: live scores on the left, countdowns on the right.
 *
 * Filtered from the cached board using the URL's selected title. The strip is
 * deliberately fixed-height, and countdowns stay static to avoid layout shifts.
 */
function TickerItem({
  match,
  reference,
  titleFilter,
}: {
  match: BoardMatch;
  reference: string;
  titleFilter: string | null;
}) {
  const home =
    match.home.short ??
    teamById.get(match.home.teamId)?.short ??
    match.home.name?.slice(0, 3).toUpperCase() ??
    match.home.teamId.slice(0, 3).toUpperCase();
  const away =
    match.away.short ??
    teamById.get(match.away.teamId)?.short ??
    match.away.name?.slice(0, 3).toUpperCase() ??
    match.away.teamId.slice(0, 3).toUpperCase();
  const title = titleById.get(match.titleId);
  const isLive = match.status === "live";
  const href = titleFilter ? `/matches?title=${encodeURIComponent(titleFilter)}` : "/matches";

  return (
    <Link
      href={href}
      className={cn(
        "group flex shrink-0 items-center gap-2 border px-2 py-1.5 transition-colors",
        isLive
          ? "border-live/35 hover:border-live/70"
          : "border-bone/10 hover:border-bone/30",
      )}
    >
      <span
        className={cn(
          "shrink-0 text-[9px] uppercase tracking-[0.08em]",
          isLive ? "text-live" : "text-bone/35",
        )}
      >
        {isLive ? "Live" : formatCountdown(match.startsAt, reference)}
      </span>

      {isLive ? (
        <span className="flex items-center gap-1.5">
          <span className="font-display text-[11px] font-bold text-bone/85">
            {home}
          </span>
          <span className="font-display text-[11px] text-bone tnum">
            {match.home.score ?? 0}
          </span>
          <span className="text-[10px] text-bone/25">:</span>
          <span className="font-display text-[11px] text-bone tnum">
            {match.away.score ?? 0}
          </span>
          <span className="font-display text-[11px] font-bold text-bone/85">
            {away}
          </span>
        </span>
      ) : (
        <span className="flex items-center gap-1.5 text-[11px]">
          <span className="font-display font-bold text-bone/75">{home}</span>
          <span className="text-bone/25">v</span>
          <span className="font-display font-bold text-bone/75">{away}</span>
          <span className="text-[10px] text-bone/40 tnum">{formatTime(match.startsAt)}</span>
        </span>
      )}

      <span className="shrink-0 text-[9px] text-bone/25">{title?.short}</span>
    </Link>
  );
}

export function LiveTickerFallback() {
  return (
    <section
      aria-label="Live scores and upcoming matches"
      aria-busy="true"
      className="border-b border-bone/10 bg-ink-2"
    >
      <div className="wrap flex h-11 items-center gap-3">
        <span className="sr-only">Loading live scores and upcoming matches</span>
      </div>
    </section>
  );
}

export function LiveTicker({ board }: { board: LiveBoard }) {
  const titleFilter = useSearchParams().get("title");
  const matchesTitle = (match: BoardMatch) => !titleFilter || match.titleId === titleFilter;
  const live = board.live.filter(matchesTitle);
  const upcoming = board.upcoming.filter(matchesTitle);
  const entries = [...live, ...upcoming].slice(0, 10);
  const boardHref = titleFilter
    ? `/matches?title=${encodeURIComponent(titleFilter)}`
    : "/matches";

  if (entries.length === 0 && !titleFilter) return null;

  return (
    <section
      aria-label="Live scores and upcoming matches"
      className="border-b border-bone/10 bg-ink-2"
    >
      <div className="wrap flex h-11 items-center gap-3">
        <span className="flex shrink-0 items-center gap-2 border-r border-bone/10 pr-3 text-[10px] text-bone/55">
          <span className="relative flex h-1.5 w-1.5">
            {live.length > 0 && (
              <span className="absolute inset-0 animate-ping rounded-full bg-live opacity-75" />
            )}
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                live.length > 0 ? "bg-live" : "bg-bone/35",
              )}
            />
          </span>
          {live.length > 0 ? `${live.length} on air` : `${upcoming.length} scheduled`}
        </span>

        <div className="hide-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {entries.map((match) => (
            <TickerItem
              key={`${match.source}-${match.id}`}
              match={match}
              reference={board.generatedAt}
              titleFilter={titleFilter}
            />
          ))}
        </div>

        <Link
          href={boardHref}
          className="hidden shrink-0 items-center gap-1.5 text-[10px] text-bone/40 transition-colors hover:text-bone sm:flex"
        >
          Full board
          <span aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}
