import { FormRun } from "@/components/standings-table";
import { TeamBadge } from "@/components/team-badge";
import { titleById } from "@/data/catalogue";
import { cn } from "@/lib/cn";
import { getTeamOrFallback } from "@/lib/content";
import type { PlayerStat, TeamStat } from "@/lib/types";

/**
 * Comparative tables.
 *
 * Both views share one rule: naught is hidden behind a tab. Everything that
 * distinguishes two rows is on screen, and rating is normalised upstream onto a
 * 0–2 scale so a MOBA mid and a tactical-FPS entry are comparable columns rather
 * than two different units pretending to be one.
 */

function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

export function TeamStatsTable({ rows }: { rows: TeamStat[] }) {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-sm text-bone/45">
        No team has played in this filter yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">
          Team performance: series record, map record, map difference, win rate,
          recent form and current streak
        </caption>
        <thead>
          <tr className="border-b border-bone/15 text-left text-[10px] font-normal text-bone/40">
            <th scope="col" className="w-8 py-2 pr-2 font-normal">#</th>
            <th scope="col" className="py-2 pr-3 font-normal">Team</th>
            <th scope="col" className="hidden py-2 pr-3 font-normal md:table-cell">Circuit</th>
            <th scope="col" className="w-16 py-2 text-center font-normal">Series</th>
            <th scope="col" className="hidden w-16 py-2 text-center font-normal sm:table-cell">
              Maps
            </th>
            <th scope="col" className="hidden w-12 py-2 text-center font-normal sm:table-cell">
              Diff
            </th>
            <th scope="col" className="w-12 py-2 text-center font-normal">Win%</th>
            <th scope="col" className="hidden w-[92px] py-2 pl-3 font-normal lg:table-cell">
              Form
            </th>
            <th scope="col" className="hidden w-10 py-2 text-center font-normal md:table-cell">
              Run
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const team = getTeamOrFallback(row.teamId);
            const title = titleById.get(row.titleId);
            const isHome = row.teamId.startsWith("avante");

            return (
              <tr
                key={row.id}
                className={cn(
                  "border-b border-bone/8 transition-colors hover:bg-bone/[0.04]",
                  isHome && "bg-cobalt/[0.10]",
                )}
              >
                <td className="py-2.5 pr-2 text-[11px] text-bone/40 tnum">{index + 1}</td>
                <td className="py-2.5 pr-3">
                  <span className="flex items-center gap-2.5">
                    <TeamBadge team={team} size="sm" />
                    <span className="min-w-0">
                      <span className={cn("block truncate", isHome ? "text-bone" : "text-bone/80")}>
                        {team.name}
                      </span>
                      <span className="block text-[9px] text-bone/30 md:hidden">
                        {title?.short} · {row.league}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="hidden py-2.5 pr-3 text-[11px] text-bone/40 md:table-cell">
                  {row.league}
                </td>
                <td className="py-2.5 text-center text-[12px] text-bone/80 tnum">
                  {row.seriesWon}–{row.seriesLost}
                </td>
                <td className="hidden py-2.5 text-center text-[12px] text-bone/50 tnum sm:table-cell">
                  {row.mapsWon}–{row.mapsLost}
                </td>
                <td
                  className={cn(
                    "hidden py-2.5 text-center text-[12px] tnum sm:table-cell",
                    row.mapDiff > 0 ? "text-bone/75" : "text-bone/40",
                  )}
                >
                  {signed(row.mapDiff)}
                </td>
                <td className="py-2.5 text-center font-display text-[13px] text-bone tnum">
                  {row.winRate}
                </td>
                <td className="hidden py-2.5 pl-3 lg:table-cell">
                  <FormRun form={row.form} />
                </td>
                <td className="hidden py-2.5 text-center text-[11px] text-bone/50 tnum md:table-cell">
                  {row.streak}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function PlayerStatsTable({ rows }: { rows: PlayerStat[] }) {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-sm text-bone/45">
        No player rows match this filter yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">
          Player performance: maps played, normalised rating, kill-to-death ratio,
          impact and MVP awards
        </caption>
        <thead>
          <tr className="border-b border-bone/15 text-left text-[10px] font-normal text-bone/40">
            <th scope="col" className="w-8 py-2 pr-2 font-normal">#</th>
            <th scope="col" className="py-2 pr-3 font-normal">Player</th>
            <th scope="col" className="hidden py-2 pr-3 font-normal sm:table-cell">Team</th>
            <th scope="col" className="hidden py-2 pr-3 font-normal md:table-cell">Role</th>
            <th scope="col" className="hidden w-12 py-2 text-center font-normal lg:table-cell">
              Maps
            </th>
            <th scope="col" className="w-14 py-2 text-center font-normal">Rating</th>
            <th scope="col" className="w-14 py-2 text-center font-normal">K/D</th>
            <th scope="col" className="hidden w-14 py-2 text-center font-normal sm:table-cell">
              Impact
            </th>
            <th scope="col" className="w-10 py-2 text-center font-normal">MVP</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const team = getTeamOrFallback(row.teamId);
            const title = titleById.get(row.titleId);
            const isHome = row.teamId.startsWith("avante");

            return (
              <tr
                key={row.id}
                className={cn(
                  "border-b border-bone/8 transition-colors hover:bg-bone/[0.04]",
                  isHome && "bg-cobalt/[0.10]",
                )}
              >
                <td className="py-2.5 pr-2 text-[11px] text-bone/40 tnum">{index + 1}</td>
                <td className="py-2.5 pr-3">
                  <span className="block truncate font-display text-[13px] text-bone">
                    {row.handle}
                  </span>
                  <span className="block truncate text-[9px] text-bone/30">
                    {row.fullName} · {title?.short}
                  </span>
                </td>
                <td className="hidden py-2.5 pr-3 sm:table-cell">
                  <span className="flex items-center gap-2">
                    <TeamBadge team={team} size="sm" />
                    <span className="truncate text-[12px] text-bone/60">{team.name}</span>
                  </span>
                </td>
                <td className="hidden py-2.5 pr-3 text-[11px] text-bone/40 md:table-cell">
                  {row.role}
                </td>
                <td className="hidden py-2.5 text-center text-[12px] text-bone/50 tnum lg:table-cell">
                  {row.maps}
                </td>
                <td className="py-2.5 text-center font-display text-[13px] text-bone tnum">
                  {row.rating.toFixed(2)}
                </td>
                <td className="py-2.5 text-center text-[12px] text-bone/70 tnum">
                  {row.kd.toFixed(2)}
                </td>
                <td className="hidden py-2.5 text-center text-[12px] text-bone/50 tnum sm:table-cell">
                  {row.impact.toFixed(2)}
                </td>
                <td className="py-2.5 text-center text-[12px] text-bone/60 tnum">
                  {row.mvps}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
