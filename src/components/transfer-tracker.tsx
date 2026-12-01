import { StatusBadge } from "@/components/status-badge";
import { TeamBadge } from "@/components/team-badge";
import { formatDate } from "@/lib/format";
import type { Team, TitleId, Transfer } from "@/lib/types";

function acronym(name: string): string {
  const cleaned = name.replace(/[^A-Za-z0-9 ]/g, " ").trim();
  if (!cleaned) return "?";
  const words = cleaned.split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

function teamOf(name: string, logoUrl: string | undefined, titleId: TitleId): Team {
  return {
    id: name,
    name,
    short: acronym(name),
    titleId,
    region: "Global",
    accent: "#6b7280",
    logoUrl,
  };
}

function TeamCell({ name, logoUrl, titleId }: { name: string; logoUrl?: string; titleId: TitleId }) {
  const team = teamOf(name, logoUrl, titleId);

  return (
    <span className="flex min-w-0 items-center gap-2">
      {logoUrl ? (
        <TeamBadge team={team} size="sm" />
      ) : (
        <span
          aria-hidden
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-bone/10 bg-ink-3 text-[8px] font-bold text-bone/45"
        >
          {team.short}
        </span>
      )}
      <span className="truncate text-bone/80">{name}</span>
    </span>
  );
}

/**
 * The transfers desk table.
 *
 * Every row shows where it came from, because a move without a source is a
 * rumour pretending to be a signing. Nothing is rendered here that a connected
 * source did not supply.
 */
export function TransferTracker({ moves }: { moves: Transfer[] }) {
  return (
    <div className="overflow-x-auto border border-bone/15 bg-ink-2">
      <table className="w-full min-w-[52rem] border-collapse text-[12px]">
        <caption className="sr-only">Player transfers and roster moves</caption>
        <thead>
          <tr className="border-b border-bone/15 text-left text-[10px] uppercase tracking-[0.08em] text-bone/40">
            <th scope="col" className="px-4 py-3 font-normal">Player</th>
            <th scope="col" className="px-4 py-3 font-normal">Role</th>
            <th scope="col" className="px-4 py-3 font-normal">From</th>
            <th scope="col" className="px-4 py-3 font-normal">To</th>
            <th scope="col" className="px-4 py-3 font-normal">Title</th>
            <th scope="col" className="px-4 py-3 font-normal">Status</th>
            <th scope="col" className="px-4 py-3 font-normal">Source</th>
            <th scope="col" className="px-4 py-3 text-right font-normal">Date</th>
          </tr>
        </thead>
        <tbody>
          {moves.map((move) => (
            <tr key={move.id} className="border-b border-bone/8 align-middle">
              <td className="px-4 py-3">
                <span className="block text-bone/85">{move.playerHandle}</span>
                {move.playerName && move.playerName !== move.playerHandle && (
                  <span className="block text-[10px] text-bone/35">{move.playerName}</span>
                )}
              </td>
              <td className="px-4 py-3 text-bone/55">{move.role}</td>
              <td className="px-4 py-3">
                <TeamCell name={move.fromTeam} logoUrl={move.fromLogoUrl} titleId={move.titleId} />
              </td>
              <td className="px-4 py-3">
                <TeamCell name={move.toTeam} logoUrl={move.toLogoUrl} titleId={move.titleId} />
              </td>
              <td className="px-4 py-3 text-bone/45">{move.league}</td>
              <td className="px-4 py-3">
                <StatusBadge status={move.status} />
              </td>
              <td className="px-4 py-3 text-bone/45">
                {move.sourceUrl ? (
                  <a
                    href={move.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
                  >
                    {move.reportedBy}
                  </a>
                ) : (
                  move.reportedBy
                )}
              </td>
              <td className="px-4 py-3 text-right text-bone/45 tnum">
                <time dateTime={move.date}>{formatDate(move.date)}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** What the desk will show once a verified feed is connected. */
export function TransferLegend() {
  const statuses = [
    { status: "confirmed", note: "Announced by the organisation or the league" },
    { status: "verbal", note: "Agreed with the player, contract not signed yet" },
    { status: "report", note: "Reported by a named journalist or outlet" },
    { status: "rumour", note: "Circulating, unconfirmed, labelled as such" },
    { status: "free-agent", note: "Between teams and open to offers" },
  ];

  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {statuses.map((entry) => (
        <div key={entry.status} className="border border-bone/10 bg-ink-2 p-4">
          <dt>
            <StatusBadge status={entry.status} />
          </dt>
          <dd className="mt-3 text-[11px] leading-relaxed text-bone/45">{entry.note}</dd>
        </div>
      ))}
    </dl>
  );
}
