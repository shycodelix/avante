import Link from "next/link";

import { titleById } from "@/data/catalogue";
import { cn } from "@/lib/cn";
import type { BoardMatch, LiveBoard } from "@/lib/esports/types";
import { getTeamOrFallback } from "@/lib/content";
import { formatCountdown, formatTime } from "@/lib/format";

/**
 * The strip under the header: live scores on the left, countdowns on the right.
 *
 * Server-rendered from the cached board and deliberately fixed-height, so a
 * refresh can swap scores without moving anything below it. There is no client
 * timer: a countdown that ticks would hydrate differently from the HTML and
 * shift the layout on every visit, which is the exact failure this avoids.
 */
function TickerItem({ match, reference }: { match: BoardMatch; reference: string }) {
  const home = getTeamOrFallback(match.home.teamId);
  const away = getTeamOrFallback(match.away.teamId);
  const title = titleById.get(match.titleId);
  const isLive = match.status === "live";

  return (
    <Link
      href="/matches"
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
            {home.short}
          </span>
          <span className="font-display text-[11px] text-bone tnum">
            {match.home.score ?? 0}
          </span>
          <span className="text-[10px] text-bone/25">:</span>
          <span className="font-display text-[11px] text-bone tnum">
            {match.away.score ?? 0}
          </span>
          <span className="font-display text-[11px] font-bold text-bone/85">
            {away.short}
          </span>
        </span>
      ) : (
        <span className="flex items-center gap-1.5 text-[11px]">
          <span className="font-display font-bold text-bone/75">{home.short}</span>
          <span className="text-bone/25">v</span>
          <span className="font-display font-bold text-bone/75">{away.short}</span>
          <span className="text-[10px] text-bone/40 tnum">{formatTime(match.startsAt)}</span>
        </span>
      )}

      <span className="shrink-0 text-[9px] text-bone/25">{title?.short}</span>
    </Link>
  );
}

export function LiveTicker({ board }: { board: LiveBoard }) {
  const entries = [...board.live, ...board.upcoming].slice(0, 10);
  if (entries.length === 0) return null;

  return (
    <section
      aria-label="Live scores and upcoming matches"
      className="border-b border-bone/10 bg-ink-2"
    >
      <div className="wrap flex h-11 items-center gap-3">
        <span className="flex shrink-0 items-center gap-2 border-r border-bone/10 pr-3 text-[10px] text-bone/55">
          <span className="relative flex h-1.5 w-1.5">
            {board.live.length > 0 && (
              <span className="absolute inset-0 animate-ping rounded-full bg-live opacity-75" />
            )}
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                board.live.length > 0 ? "bg-live" : "bg-bone/35",
              )}
            />
          </span>
          {board.live.length > 0
            ? `${board.live.length} on air`
            : `${board.upcoming.length} scheduled`}
        </span>

        <div className="hide-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {entries.map((match) => (
            <TickerItem
              key={`${match.source}-${match.id}`}
              match={match}
              reference={board.generatedAt}
            />
          ))}
        </div>

        <Link
          href="/matches"
          className="hidden shrink-0 items-center gap-1.5 text-[10px] text-bone/40 transition-colors hover:text-bone sm:flex"
        >
          Full board
          <span aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}
