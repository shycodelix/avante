import { TeamBadge } from "@/components/team-badge";
import type { OpenDotaStats } from "@/lib/esports/providers/opendota-stats";
import { formatDate, formatTime } from "@/lib/format";
import type { Team } from "@/lib/types";

export function OpenDotaStatsPanel({ data }: { data: OpenDotaStats }) {
  return (
    <section className="mb-14 border border-bone/15 bg-ink-2 p-5 md:p-7">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-bone/10 pb-4">
        <div>
          <p className="text-[10px] text-bone/40">Live Dota 2 data</p>
          <h2 className="mt-1 font-display text-2xl tracking-[-0.03em] text-bone">
            OpenDota pro rankings
          </h2>
        </div>
        <p className="text-[10px] text-bone/35">
          {data.updatedAt
            ? `Updated ${formatDate(data.updatedAt)} ${formatTime(data.updatedAt)} PHT`
            : "Waiting for live data"}
        </p>
      </div>

      {data.note && <p className="mb-4 text-[11px] text-bone/50">{data.note}</p>}

      <div className="grid gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <h3 className="mb-2 text-[11px] text-bone/55">Teams · rating and win-loss record</h3>
          {data.teams.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[12px]">
                <caption className="sr-only">OpenDota Dota 2 pro team ratings and records</caption>
                <thead>
                  <tr className="border-b border-bone/15 text-left text-[10px] text-bone/40">
                    <th scope="col" className="py-2 pr-3 font-normal">Team</th>
                    <th scope="col" className="py-2 text-right font-normal">Rating</th>
                    <th scope="col" className="py-2 pl-3 text-right font-normal">W–L</th>
                  </tr>
                </thead>
                <tbody>
                  {data.teams.map((team) => (
                    <tr key={team.id} className="border-b border-bone/8">
                      <td className="py-2.5 pr-3 text-bone/80">
                        <span className="flex items-center gap-2">
                          <TeamBadge
                            team={{
                              id: String(team.id),
                              name: team.name,
                              short: team.tag || team.name.slice(0, 3),
                              titleId: "dota-2",
                              region: "Global",
                              accent: "#6b7280",
                              logoUrl: team.logoUrl,
                            } satisfies Team}
                            size="sm"
                          />
                          <span>
                            {team.tag || team.name}
                            {team.tag && team.tag !== team.name && (
                              <span className="ml-2 text-bone/40">{team.name}</span>
                            )}
                          </span>
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-bone/65 tnum">
                        {team.rating.toFixed(0)}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-bone/55 tnum">
                        {team.wins}–{team.losses}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-4 text-[11px] text-bone/40">No team rankings are available right now.</p>
          )}
        </div>

        <div className="min-w-0">
          <h3 className="mb-2 text-[11px] text-bone/55">Pro players · career aggregates</h3>
          {data.players.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[12px]">
                <caption className="sr-only">
                  OpenDota pro-player games, KDA, K/D, gold per minute and win-loss record
                </caption>
                <thead>
                  <tr className="border-b border-bone/15 text-left text-[10px] text-bone/40">
                    <th scope="col" className="py-2 pr-3 font-normal">Player</th>
                    <th scope="col" className="py-2 text-right font-normal">Games</th>
                    <th scope="col" className="py-2 pl-3 text-right font-normal">KDA</th>
                    <th scope="col" className="py-2 pl-3 text-right font-normal">K/D</th>
                    <th scope="col" className="py-2 pl-3 text-right font-normal">GPM</th>
                    <th scope="col" className="py-2 pl-3 text-right font-normal">W–L</th>
                  </tr>
                </thead>
                <tbody>
                  {data.players.map((player) => (
                    <tr key={player.accountId} className="border-b border-bone/8">
                      <td className="py-2.5 pr-3">
                        <a
                          href={`https://www.opendota.com/players/${player.accountId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="block text-bone/80 transition-colors hover:text-bone"
                        >
                          {player.handle}
                        </a>
                        <span className="block text-[10px] text-bone/35">
                          {player.team}{player.country ? ` · ${player.country}` : ""}
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-bone/55 tnum">{player.games}</td>
                      <td className="py-2.5 pl-3 text-right text-bone/65 tnum">
                        {player.kda?.toFixed(2) ?? "—"}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-bone/55 tnum">
                        {player.kd?.toFixed(2) ?? "—"}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-bone/55 tnum">
                        {player.gpm?.toFixed(0) ?? "—"}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-bone/55 tnum">
                        {player.wins}–{player.losses}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-4 text-[11px] text-bone/40">No player aggregates are available right now.</p>
          )}
        </div>
      </div>
      <p className="mt-5 text-[10px] text-bone/30">
        Source: <a href="https://www.opendota.com" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-bone/60">OpenDota</a>. Dota-only provider metrics; not normalised against other games.
      </p>
    </section>
  );
}
