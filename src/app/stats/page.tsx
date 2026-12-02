import type { Metadata } from "next";
import Link from "next/link";

import { allowedValue, canonicalPath, openGraphBase } from "@/lib/site";

import { FilterBar } from "@/components/filter-bar";
import { OpenDotaStatsPanel } from "@/components/opendota-stats";
import { PageHeader } from "@/components/page-header";
import { RecentTeamForm } from "@/components/recent-team-form";
import { getLiveBoard, getOpenDotaStats, getTitles } from "@/lib/content";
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
      "Provider-derived recent team records across covered esports titles, with OpenDota team rankings and player aggregates for Dota 2.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical),
  };
}

export const dynamic = "force-dynamic";

interface StatsPageProps {
  searchParams: Promise<{ title?: string; q?: string }>;
}

export default async function StatsPage({ searchParams }: StatsPageProps) {
  const params = await searchParams;
  const titleId = (params.title ?? "all") as TitleId | "all";
  const q = params.q ?? "";
  const includesDota = titleId === "all" || titleId === "dota-2";

  const [titles, openDota, board] = await Promise.all([
    Promise.resolve(getTitles()),
    includesDota ? getOpenDotaStats() : Promise.resolve(null),
    getLiveBoard(),
  ]);
  const teamRecords = board.teamRecords.filter(
    (record) => titleId === "all" || record.titleId === titleId,
  );

  const needle = q.trim().toLowerCase();
  const teams = openDota?.teams.filter((team) =>
    `${team.tag} ${team.name}`.toLowerCase().includes(needle),
  ) ?? [];
  const players = openDota?.players.filter((player) =>
    `${player.handle} ${player.realName} ${player.team} ${player.country}`
      .toLowerCase()
      .includes(needle),
  ) ?? [];
  const filteredRecords = teamRecords.filter((record) =>
    record.name.toLowerCase().includes(needle),
  );
  const data = openDota ? { ...openDota, teams, players } : null;
  const titleCount = new Set([
    ...filteredRecords.map((record) => record.titleId),
    ...(teams.length > 0 || players.length > 0 ? ["dota-2"] : []),
  ]).size;
  const teamCount = new Set([
    ...filteredRecords.map((record) => `${record.titleId}:${record.teamId}`),
    ...teams.map((team) => `dota-2:opendota-${team.id}`),
  ]).size;

  return (
    <>
      <PageHeader
        label="Stats"
        title={
          <>
            What the feeds,
            <br />
            actually report.
          </>
        }
        description="Recent win-loss records come from scored provider results. OpenDota adds Dota 2 team ratings and player aggregates; no cross-game performance metric is inferred."
        meta={[
          { label: "Teams", value: String(teamCount) },
          { label: "Players", value: String(players.length) },
          { label: "Titles", value: String(titleCount) },
        ]}
      />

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
        resultLabel={`${filteredRecords.length} recent team records · ${players.length} players in this view`}
      />

      <div className="wrap py-12 md:py-16">
        {filteredRecords.length > 0 && <RecentTeamForm records={filteredRecords} />}
        {data && <OpenDotaStatsPanel data={data} />}
        {!data && filteredRecords.length === 0 && (
          <div className="border border-bone/15 bg-ink-2 p-8">
            <h2 className="display-lg">No scored results for this title.</h2>
            <p className="mt-3 max-w-xl text-sm text-bone/55">
              Team records appear when a connected provider returns completed matches with scores.
            </p>
          </div>
        )}

        <div className="mt-14 flex flex-wrap items-start justify-between gap-6 border-t border-bone/10 pt-6">
          <p className="max-w-2xl text-[11px] leading-relaxed text-bone/35">
            OpenDota metrics retain their Dota 2 source meaning and are not
            normalised against other games.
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
