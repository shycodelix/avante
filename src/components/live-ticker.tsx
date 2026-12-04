"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { TeamBadge } from "@/components/team-badge";
import { teamById, titleById } from "@/data/catalogue";
import { cn } from "@/lib/cn";
import type { BoardMatch, LiveBoard } from "@/lib/esports/types";
import { formatCountdown, formatTime } from "@/lib/format";
import type { Team } from "@/lib/types";

/**
 * The strip under the header: live scores on the left, countdowns on the right.
 *
 * Filtered from the cached board using the URL's selected title. The strip is
 * deliberately fixed-height, and countdowns stay static to avoid layout shifts.
 */
function tickerTeam(match: BoardMatch, side: "home" | "away"): Team {
  const entry = match[side];
  const known = teamById.get(entry.teamId);
  if (known) return { ...known, logoUrl: entry.logoUrl ?? known.logoUrl };
  return {
    id: entry.teamId,
    name: entry.name ?? entry.teamId,
    short: entry.short ?? (entry.name ?? entry.teamId).slice(0, 3).toUpperCase(),
    titleId: match.titleId,
    region: "Global",
    accent: "#6b7280",
    logoUrl: entry.logoUrl,
  };
}

function TickerItem({
  match,
  reference,
  titleFilter,
}: {
  match: BoardMatch;
  reference: string;
  titleFilter: string | null;
}) {
  const homeTeam = tickerTeam(match, "home");
  const awayTeam = tickerTeam(match, "away");
  const home = homeTeam.short;
  const away = awayTeam.short;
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
          <TeamBadge team={homeTeam} size="sm" className="h-5 w-5" />
          <span className="font-display text-[11px] font-bold text-bone/85">{home}</span>
          <span className="font-display text-[11px] text-bone tnum">
            {match.home.score ?? 0}
          </span>
          <span className="text-[10px] text-bone/25">:</span>
          <span className="font-display text-[11px] text-bone tnum">
            {match.away.score ?? 0}
          </span>
          <span className="font-display text-[11px] font-bold text-bone/85">{away}</span>
          <TeamBadge team={awayTeam} size="sm" className="h-5 w-5" />
        </span>
      ) : (
        <span className="flex items-center gap-1.5 text-[11px]">
          <TeamBadge team={homeTeam} size="sm" className="h-5 w-5" />
          <span className="font-display font-bold text-bone/75">{home}</span>
          <span className="text-bone/25">v</span>
          <span className="font-display font-bold text-bone/75">{away}</span>
          <TeamBadge team={awayTeam} size="sm" className="h-5 w-5" />
          <span className="text-[10px] text-bone/40 tnum">{formatTime(match.startsAt)}</span>
        </span>
      )}

      <span className="shrink-0 text-[9px] text-bone/25">{title?.short}</span>
      <span className="max-w-28 truncate border border-bone/10 px-1.5 py-0.5 text-[9px] text-bone/45">
        {match.tournament}
      </span>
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
  const [currentBoard, setCurrentBoard] = useState(board);
  const titleFilter = useSearchParams().get("title");
  // The tag of the board already on screen, so an unchanged window is a 304.
  const etag = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      // A hidden tab polls nothing: the strip only matters while it is seen.
      if (document.visibilityState === "hidden") return;
      try {
        const response = await fetch("/api/ticker", {
          cache: "no-store",
          signal: AbortSignal.timeout(8_000),
          headers: etag.current ? { "if-none-match": etag.current } : undefined,
        });
        // Nothing has moved since the last read: keep the board as it is.
        if (response.status === 304) return;
        if (!response.ok) return;
        const payload: unknown = await response.json();
        if (typeof payload !== "object" || payload === null) return;
        const data = payload as Partial<Pick<LiveBoard, "generatedAt" | "degraded" | "live" | "upcoming">>;
        if (
          !active ||
          typeof data.generatedAt !== "string" ||
          !Array.isArray(data.live) ||
          !Array.isArray(data.upcoming)
        ) return;

        // A refresh is often a provider window timing out, which returns no rows
        // rather than newer ones. Swapping that in hid the whole strip until a
        // reload, so an empty refresh keeps the board already on screen.
        if (data.live.length === 0 && data.upcoming.length === 0) return;

        etag.current = response.headers.get("etag");
        setCurrentBoard((current) => ({ ...current, ...data }));
      } catch {
        // Keep the last server-rendered ticker when the refresh route is unavailable.
      }
    };
    const timer = window.setInterval(refresh, 60_000);
    // Coming back to the tab should not wait out the rest of the interval.
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const matchesTitle = (match: BoardMatch) => !titleFilter || match.titleId === titleFilter;
  const live = currentBoard.live.filter(matchesTitle);
  const upcoming = currentBoard.upcoming.filter(matchesTitle);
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
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                live.length > 0 ? "bg-live" : "bg-bone/35",
              )}
            />
          </span>
          {live.length > 0 ? `${live.length} on air` : `${upcoming.length} scheduled`}
        </span>

        <div
          // A scrollable region keyboard readers can reach: without focus it is
          // reachable only by pointer on a desktop pointer device. The group role
          // is what makes the label reach a reader; a bare focusable div has no
          // semantics to attach it to.
          tabIndex={0}
          role="group"
          aria-label="Live and upcoming matches, scrolls sideways"
          className="hide-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto focus-visible:outline focus-visible:outline-1 focus-visible:outline-cobalt"
        >
          {entries.length === 0 ? (
            <span className="text-[10px] text-bone/40">
              No matches for this title in the fetched window.
            </span>
          ) : (
            entries.map((match) => (
              <TickerItem
                key={`${match.source}-${match.id}`}
                match={match}
                reference={currentBoard.generatedAt}
                titleFilter={titleFilter}
              />
            ))
          )}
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
