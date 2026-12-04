import Link from "next/link";

import { TeamBadge } from "@/components/team-badge";
import { teamById, titles } from "@/data/catalogue";
import { circuitFor } from "@/lib/esports/circuits";
import type { Team, TeamRecord } from "@/lib/types";

export function RecentTeamForm({ records }: { records: TeamRecord[] }) {
  const groups = titles
    .map((title) => ({
      title,
      records: records.filter((record) => record.titleId === title.id).slice(0, 10),
    }))
    .filter((group) => group.records.length > 0);

  return (
    <section className="mb-10 border border-bone/15 bg-ink-2 p-5 md:p-7">
      <header className="mb-5 border-b border-bone/10 pb-4">
        <h2 className="font-display text-2xl tracking-[-0.03em] text-bone">
          Recent team records
        </h2>
        <p className="mt-2 text-[11px] text-bone/40">
          Provider-scored results in the fetched window. These are not official standings.
        </p>
      </header>

      {groups.length > 0 ? (
        <div className="space-y-8">
          {groups.map(({ title, records: titleRecords }) => {
            const circuit = circuitFor(title.id);

            return (
            <div key={title.id} className="min-w-0">
              <h3 className="mb-2 text-[12px] text-bone/70">{title.name}</h3>
              {/* A record is read inside its own circuit: VCT league, Dota
                  circuit, Valve standings. The parameters are printed so two
                  titles' numbers are never read as one table. */}
              {circuit && (
                <p className="mb-3 flex flex-wrap items-center gap-1.5 text-[10px] text-bone/60">
                  <span className="text-bone/70">{circuit.circuit}</span>
                  {circuit.parameters.map((parameter) => (
                    <span
                      key={parameter.label}
                      className="border border-bone/15 px-1.5 py-0.5"
                    >
                      {parameter.label}
                    </span>
                  ))}
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-[12px]">
                  <caption className="sr-only">Recent {title.name} team records</caption>
                  <thead>
                    <tr className="border-b border-bone/15 text-left text-[10px] text-bone/40">
                      <th scope="col" className="py-2 pr-3 font-normal">Team</th>
                      <th scope="col" className="py-2 text-right font-normal">W–L</th>
                      <th scope="col" className="py-2 pl-3 text-right font-normal">Played</th>
                      <th scope="col" className="py-2 pl-3 text-right font-normal">Win rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {titleRecords.map((record) => {
                      const team: Team = {
                        id: record.teamId,
                        name: record.name,
                        short: record.name.slice(0, 3).toUpperCase(),
                        titleId: record.titleId,
                        region: "Global",
                        accent: "#6b7280",
                        logoUrl: record.logoUrl,
                      };
                      return (
                        <tr key={record.teamId} className="border-b border-bone/8">
                          <td className="py-2.5 pr-3 text-bone/80">
                            <span className="flex items-center gap-2">
                              <TeamBadge team={team} size="sm" />
                              {/* Only a catalogued team has a page here; a
                                  provider-only org would link to a 404. */}
                              {teamById.has(record.teamId) ? (
                                <Link
                                  href={`/teams/${record.teamId}`}
                                  className="underline-offset-4 transition-colors hover:text-bone hover:underline"
                                >
                                  {record.name}
                                </Link>
                              ) : (
                                record.name
                              )}
                            </span>
                          </td>
                          <td className="py-2.5 text-right text-bone/65 tnum">
                            {record.wins}–{record.losses}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-bone/55 tnum">
                            {record.played}
                          </td>
                          <td className="py-2.5 pl-3 text-right text-bone/55 tnum">
                            {Math.round((record.wins / record.played) * 100)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            );
          })}
        </div>
      ) : (
        <p className="py-4 text-[11px] text-bone/40">
          No completed provider results with scores are available for this title.
        </p>
      )}
    </section>
  );
}
