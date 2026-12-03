import type { ReactNode } from "react";

import { CountryFlag } from "@/components/ui/country-flag";
import { cn } from "@/lib/cn";
import type { ProPlayer } from "@/lib/esports/types";

const STATUS_LABEL: Record<ProPlayer["status"], string> = {
  active: "Active",
  substitute: "Sub",
  inactive: "Inactive",
  coach: "Head coach",
  analyst: "Analyst",
  manager: "Manager",
};

const STATUS_TONE: Record<ProPlayer["status"], string> = {
  active: "border-bone/20 text-bone/70",
  substitute: "border-cobalt/50 text-cobalt-text",
  inactive: "border-bone/15 text-bone/50",
  coach: "border-bone/20 text-bone/70",
  analyst: "border-bone/15 text-bone/60",
  manager: "border-bone/15 text-bone/60",
};

/**
 * One roster member.
 *
 * The country flag comes from `<CountryFlag />` so an upstream `PH`, `PHL` or
 * `🇵🇭` all render the same image, and a missing portrait degrades to a
 * monogram instead of an empty frame.
 */
export function PlayerCard({
  player,
  teamName,
  teamSlug,
  eager = false,
  showStatus = false,
  className,
}: {
  player: ProPlayer;
  teamName?: string;
  teamSlug?: string;
  eager?: boolean;
  showStatus?: boolean;
  className?: string;
}) {
  const monogram = player.ign.slice(0, 2).toUpperCase();
  // Bench and inactive players are real roster members, but they are not the
  // starting five: a dashed frame and a muted name keep that distinction visible
  // without hiding the person.
  const isBench = player.status === "substitute" || player.status === "inactive";

  return (
    <article
      data-status={player.status}
      className={cn(
        "group relative flex flex-col border border-bone/10 bg-ink-2 p-4 transition-colors hover:border-bone/25",
        isBench && "border-dashed border-bone/20 bg-ink/55",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-[10px] text-bone/59">
          <CountryFlag country={player.countryIso2 ?? player.countryLabel} eager={eager} size={20} />
          <span>{player.countryLabel ?? "Country unlisted"}</span>
        </div>
        {showStatus && (
          <span
            className={cn(
              "border px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em]",
              STATUS_TONE[player.status],
            )}
          >
            {STATUS_LABEL[player.status]}
          </span>
        )}
      </div>

      <div className="mt-6 flex items-end gap-3">
        <div
          className={cn(
            "relative h-14 w-14 shrink-0 overflow-hidden border border-bone/15 bg-ink-3",
            isBench && "opacity-60 grayscale",
          )}
        >
          {player.portraitUrl ? (
            // Portraits are hotlinked from the source CDN at a fixed 56px box;
            // next/image would proxy and re-encode each one for no benefit.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={player.portraitUrl}
              alt=""
              width={56}
              height={56}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="flex h-full w-full items-center justify-center font-display text-[15px] tracking-[-0.02em] text-bone/45"
            >
              {monogram}
            </span>
          )}
        </div>

        <div className="min-w-0">
          <h3
            className={cn(
              "truncate font-display text-[1.5rem] leading-none tracking-[-0.04em]",
              isBench ? "text-bone/70" : "text-bone",
            )}
          >
            {player.ign}
          </h3>
          <p className="mt-1.5 truncate text-[11px] text-bone/61">
            {player.realName ?? player.role ?? "Roster member"}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-bone/10 pt-3 text-[10px] text-bone/55">
        {teamSlug && teamName ? (
          <a href={`/teams/${teamSlug}`} className="truncate hover:text-bone/80">
            {teamName}
          </a>
        ) : (
          <span className="truncate">{teamName ?? "Free agent"}</span>
        )}
        {player.profileUrl ? (
          <a
            href={player.profileUrl}
            rel="noreferrer noopener"
            target="_blank"
            className="shrink-0 underline decoration-bone/25 underline-offset-4 hover:text-bone/80"
          >
            Source
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function RosterGroup({
  title,
  note,
  players,
  teamName,
  teamSlug,
  eager,
  children,
}: {
  title: string;
  note?: string;
  players: ProPlayer[];
  teamName: string;
  teamSlug: string;
  eager?: boolean;
  children?: ReactNode;
}) {
  if (players.length === 0) return null;

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-bone/15 pb-3">
        <h2 className="font-display text-[1.25rem] tracking-[-0.03em] text-bone">{title}</h2>
        <span className="text-[10px] text-bone/55">
          {players.length} {players.length === 1 ? "person" : "people"}
          {note ? ` · ${note}` : ""}
        </span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {players.map((player) => (
          <PlayerCard
            key={player.id}
            player={player}
            teamName={teamName}
            teamSlug={teamSlug}
            eager={eager}
            showStatus
          />
        ))}
      </div>
      {children}
    </section>
  );
}
