import Link from "next/link";

import { TeamBadge } from "@/components/team-badge";
import { teamById, titleById } from "@/data/catalogue";
import type { PandaScoreStandingsResult } from "@/lib/esports/providers/pandascore-standings";
import type { Team } from "@/lib/types";
import { formatDate, formatDateRange, formatTime } from "@/lib/format";

export function TournamentStandings({ data }: { data: PandaScoreStandingsResult }) {
  return (
    <div className="space-y-5">
      {data.note && (
        <p
          className="border border-bone/15 bg-ink-2 px-4 py-3 text-[12px] text-bone/70"
          role={data.issues.length > 0 ? "alert" : "status"}
        >
          {data.note}
          {data.issues.length > 0 && (
            <span className="mt-1 block text-[11px] text-bone/55">
              {data.issues.slice(0, 2).join(" ")}
            </span>
          )}
        </p>
      )}

      {data.tables.map((table) => {
        const title = titleById.get(table.titleId);
        const hasRecords = table.rows.some(
          (row) => row.wins !== undefined || row.losses !== undefined,
        );
        const hasGameRecords = table.rows.some(
          (row) => row.gameWins !== undefined || row.gameLosses !== undefined,
        );

        return (
          <section
            key={table.tournamentId}
            className="border border-bone/15 bg-ink-2 p-4 md:p-6"
          >
            <header className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-bone/10 pb-4">
              <div className="min-w-0">
                <p className="text-[10px] text-bone/55">
                  {title?.short ?? table.titleId} · PandaScore tournament standings
                </p>
                <h2 className="mt-1 font-display text-xl leading-tight text-bone md:text-2xl">
                  {table.tournamentName}
                </h2>
              </div>
              <time
                className="text-[10px] text-bone/55 tnum"
                dateTime={data.fetchedAt ?? table.endsAt}
              >
                {data.fetchedAt
                  ? `Updated ${formatDate(data.fetchedAt)} ${formatTime(data.fetchedAt)} PHT`
                  : formatDateRange(table.startsAt, table.endsAt)}
              </time>
            </header>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[12px]">
                <caption className="sr-only">
                  {table.tournamentName} standings from PandaScore
                </caption>
                <thead>
                  <tr className="border-b border-bone/15 text-left text-[10px] text-bone/60">
                    <th scope="col" className="py-2 pr-3 font-normal">Rank</th>
                    <th scope="col" className="py-2 pr-3 font-normal">Team</th>
                    {hasRecords && (
                      <th scope="col" className="py-2 pl-3 text-right font-normal">W–L</th>
                    )}
                    {hasGameRecords && (
                      <th scope="col" className="py-2 pl-3 text-right font-normal">Game W–L–T</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, index) => {
                    const team: Team = {
                      id: row.teamId,
                      name: row.teamName,
                      short: row.acronym ?? row.teamName.slice(0, 3),
                      titleId: table.titleId,
                      region: "Global",
                      accent: "#6b7280",
                      logoUrl: row.logoUrl,
                    };

                    return (
                      <tr key={`${row.teamId}:${index}`} className="border-b border-bone/8">
                        <td className="py-2.5 pr-3 text-bone/80 tnum">{row.rank}</td>
                        <td className="py-2.5 pr-3 text-bone/80">
                          <span className="flex items-center gap-2">
                            <TeamBadge team={team} size="sm" />
                            <span className="min-w-0">
                              {/* Only a catalogued team has a page here; a
                                  provider-only org would link to a 404. */}
                              <span className="block truncate">
                                {teamById.has(row.teamId) ? (
                                  <Link
                                    href={`/teams/${row.teamId}`}
                                    className="underline-offset-4 transition-colors hover:text-bone hover:underline"
                                  >
                                    {row.teamName}
                                  </Link>
                                ) : (
                                  row.teamName
                                )}
                              </span>
                              {row.location && (
                                <span className="block truncate text-[10px] text-bone/55">
                                  {row.location}
                                </span>
                              )}
                            </span>
                          </span>
                        </td>
                        {hasRecords && (
                          <td className="py-2.5 pl-3 text-right text-bone/70 tnum">
                            {row.wins !== undefined && row.losses !== undefined
                              ? `${row.wins}–${row.losses}`
                              : "—"}
                          </td>
                        )}
                        {hasGameRecords && (
                          <td className="py-2.5 pl-3 text-right text-bone/70 tnum">
                            {row.gameWins !== undefined && row.gameLosses !== undefined
                              ? `${row.gameWins}–${row.gameLosses}${row.gameTies ? `–${row.gameTies}` : ""}`
                              : "—"}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      {data.tables.length > 0 && (
        <p className="text-[10px] text-bone/55">
          Source: <a href="https://pandascore.co" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-bone">PandaScore</a>. These are event standings, not season circuit points.
        </p>
      )}
    </div>
  );
}
