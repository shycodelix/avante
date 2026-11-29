import type { Metadata } from "next";
import Link from "next/link";

import { allowedValue, canonicalPath, openGraphBase } from "@/lib/site";

import { DataFreshness } from "@/components/data-freshness";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { PlayerStatsTable, TeamStatsTable } from "@/components/stats-table";
import { getLiveBoard, getPlayerStats, getTeamStats, getTitles } from "@/lib/content";
import type { TitleId } from "@/lib/types";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; q?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const canonical = canonicalPath("/stats", {
    title: allowedValue(params.title, getTitles().map((title) => title.id)),
  });

  return {
    title: "Team & player stats",
    description:
      "Comparative team win rates, series and map records, and player performance tables across every title Avante covers, on one normalised rating scale.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical),
  };
}

export const revalidate = 300;

interface StatsPageProps {
  searchParams: Promise<{ title?: string; q?: string }>;
}

export default async function StatsPage({ searchParams }: StatsPageProps) {
  const params = await searchParams;
  const titleId = (params.title ?? "all") as TitleId | "all";
  const q = params.q ?? "";

  const [teams, players, titles, board] = await Promise.all([
    getTeamStats({ titleId, q }),
    getPlayerStats({ titleId, q }),
    Promise.resolve(getTitles()),
    getLiveBoard(),
  ]);

  const bestTeam = teams[0];
  const bestPlayer = players[0];

  return (
    <>
      <PageHeader
        label="Stats"
        title={
          <>
            One scale,
            <br />
            every title.
          </>
        }
        description="Team win rates, series and map records, and player performance — normalised so a VALORANT map and a Dota game can sit in the same table without pretending to share a unit."
        meta={[
          { label: "Teams", value: String(teams.length) },
          { label: "Players", value: String(players.length) },
          { label: "Titles", value: String(new Set(teams.map((row) => row.titleId)).size) },
        ]}
      >
        <DataFreshness board={board} className="mt-6" />
      </PageHeader>

      <FilterBar
        basePath="/stats"
        groups={[
          {
            key: "title",
            label: "Title",
            options: [
              { value: "all", label: "All titles" },
              ...titles.map((title) => ({ value: title.id, label: title.short })),
            ],
          },
        ]}
        current={{ title: params.title, q: params.q }}
        searchPlaceholder="Search a team or player"
        resultLabel={`${teams.length} teams · ${players.length} players in this view`}
      />

      <div className="wrap py-12 md:py-16">
        {(bestTeam || bestPlayer) && (
          <div className="mb-12 grid gap-3 sm:grid-cols-2">
            {bestTeam && (
              <div className="border border-bone/10 bg-ink-2 p-5">
                <p className="text-[10px] uppercase tracking-[0.1em] text-bone/35">
                  Best win rate in view
                </p>
                <p className="mt-2 font-display text-[1.6rem] leading-none tracking-[-0.03em] text-bone">
                  {bestTeam.winRate}%
                </p>
                <p className="mt-2 text-[11px] text-bone/45">
                  {bestTeam.league} · {bestTeam.seriesWon}–{bestTeam.seriesLost} series
                </p>
              </div>
            )}
            {bestPlayer && (
              <div className="border border-bone/10 bg-ink-2 p-5">
                <p className="text-[10px] uppercase tracking-[0.1em] text-bone/35">
                  Highest rating in view
                </p>
                <p className="mt-2 font-display text-[1.6rem] leading-none tracking-[-0.03em] text-bone">
                  {bestPlayer.handle}
                </p>
                <p className="mt-2 text-[11px] text-bone/45">
                  {bestPlayer.rating.toFixed(2)} rating · {bestPlayer.role} ·{" "}
                  {bestPlayer.maps} maps
                </p>
              </div>
            )}
          </div>
        )}

        <section>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3 border-b border-bone/15 pb-3">
            <h2 className="font-display text-xl tracking-[-0.02em]">Team tables</h2>
            <span className="text-[10px] text-bone/35">
              Sorted by series win rate · tiebreak on map difference
            </span>
          </div>
          <TeamStatsTable rows={teams} />
        </section>

        <section className="mt-16">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3 border-b border-bone/15 pb-3">
            <h2 className="font-display text-xl tracking-[-0.02em]">Player tables</h2>
            <span className="text-[10px] text-bone/35">
              Sorted by normalised rating · 0–2 scale
            </span>
          </div>
          <PlayerStatsTable rows={players} />
        </section>

        <div className="mt-14 flex flex-wrap items-start justify-between gap-6 border-t border-bone/10 pt-6">
          <p className="max-w-2xl text-[11px] leading-relaxed text-bone/35">
            Rating is normalised onto a 0–2 scale so titles can share a column;
            K/D and impact keep their source meaning and are not comparable across
            games beyond their own title. Feeds are cached and refreshed on a
            schedule — see the freshness stamp above.
          </p>
          <Link
            href="/tournaments"
            className="shrink-0 border-b border-bone/25 pb-1 text-[11px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
          >
            Tournament coverage →
          </Link>
        </div>
      </div>
    </>
  );
}
