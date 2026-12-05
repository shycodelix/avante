import { TeamBadge } from "@/components/team-badge";
import { cn } from "@/lib/cn";
import { getTeamOrFallback } from "@/lib/content";
import { formatKickoff } from "@/lib/format";
import type { BracketMatch, Tournament } from "@/lib/types";

/**
 * Bracket and group snapshots.
 *
 * A bracket slot is not a fixture: "winner of QF1" has a position and no match.
 * That is why `BracketMatch` carries its own teams and scores instead of a
 * `Match` reference, and why an unknown id falls back to a monogram rather than
 * blowing up the page.
 */

function Slot({
  teamId,
  name,
  short,
  logoUrl,
  score,
  winner,
  scheduled,
}: {
  teamId: string;
  name?: string;
  short?: string;
  logoUrl?: string;
  score: number | null;
  winner: boolean;
  scheduled: boolean;
}) {
  const team = getTeamOrFallback(teamId, name, short, logoUrl);

  return (
    <span className="flex items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-2">
        <TeamBadge team={team} size="sm" />
        <span
          className={cn(
            "truncate text-[12px]",
            scheduled || !winner ? "text-bone/60" : "text-bone",
          )}
        >
          {team.name}
        </span>
      </span>
      <span
        className={cn(
          "shrink-0 font-display text-[13px] tnum",
          score === null ? "text-bone/20" : winner ? "text-bone" : "text-bone/45",
        )}
      >
        {score ?? "–"}
      </span>
    </span>
  );
}

function BracketRow({ match }: { match: BracketMatch }) {
  const scheduled = match.status === "upcoming";
  const homeWinner =
    match.homeScore !== null &&
    match.awayScore !== null &&
    match.homeScore > match.awayScore;
  const awayWinner =
    match.homeScore !== null &&
    match.awayScore !== null &&
    match.awayScore > match.homeScore;

  return (
    <li
      className={cn(
        "border border-bone/10 bg-ink/40 p-3",
        match.status === "live" && "border-live/40",
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-[10px]">
        <span className="text-bone/40">
          {match.label} · BO{match.bestOf}
        </span>
        <span
          className={cn(
            "flex items-center gap-1.5",
            match.status === "live" ? "text-live" : "text-bone/30",
          )}
        >
          {match.status === "live" && (
            <span className="h-1 w-1 rounded-full bg-live" aria-hidden />
          )}
          {match.status === "live"
            ? "Live"
            : match.status === "completed"
              ? "Final"
              : match.startsAt
                ? formatKickoff(match.startsAt)
                : "TBD"}
        </span>
      </div>

      <div className="space-y-1.5">
        <Slot
          teamId={match.home}
          name={match.homeName}
          short={match.homeShort}
          logoUrl={match.homeLogoUrl}
          score={match.homeScore}
          winner={homeWinner}
          scheduled={scheduled}
        />
        <Slot
          teamId={match.away}
          name={match.awayName}
          short={match.awayShort}
          logoUrl={match.awayLogoUrl}
          score={match.awayScore}
          winner={awayWinner}
          scheduled={scheduled}
        />
      </div>

      {match.note && (
        <p className="mt-2 border-t border-bone/10 pt-2 text-[10px] leading-relaxed text-bone/40">
          {match.note}
        </p>
      )}
    </li>
  );
}

export function BracketSnapshot({ tournament }: { tournament: Tournament }) {
  if (tournament.rounds.length === 0) {
    return (
      <p className="text-[11px] text-bone/35">
        No stage matches were returned for this tournament.
      </p>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {tournament.rounds.map((round, index) => {
        // The tournament id is in the heading id, so two brackets on one page
        // can never share one.
        const headingId = `bracket-${tournament.id}-${index}`;
        return (
          <section key={`${tournament.id}-${round.name}`} aria-labelledby={headingId}>
            <h3
              id={headingId}
              className="mb-2 flex items-center justify-between gap-2 border-b border-bone/10 pb-1.5 text-[10px] uppercase tracking-[0.08em] text-bone/40"
            >
              {round.name}
              <span className="text-bone/25">{round.matches.length}</span>
            </h3>
            <ul className="space-y-2">
              {round.matches.map((match) => (
                <BracketRow key={match.id} match={match} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
