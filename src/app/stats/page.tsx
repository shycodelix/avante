import type { Metadata } from "next";
import Link from "next/link";

import { allowedValue, canonicalPath, openGraphBase } from "@/lib/site";

import { FilterBar } from "@/components/filter-bar";
import { OpenDotaStatsPanel } from "@/components/opendota-stats";
import { PageHeader } from "@/components/page-header";
import { getOpenDotaStats, getTitles } from "@/lib/content";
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
      "Dota 2 team rankings and pro-player aggregates from OpenDota. Other titles are shown only when a connected provider supplies statistics.",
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
  const includesDota = titleId === "all" || titleId === "dota-2";

  const [titles, openDota] = await Promise.all([
    Promise.resolve(getTitles()),
    includesDota ? getOpenDotaStats() : Promise.resolve(null),
  ]);

  const needle = q.trim().toLowerCase();
  const teams = openDota?.teams.filter((team) =>
    `${team.tag} ${team.name}`.toLowerCase().includes(needle),
  ) ?? [];
  const players = openDota?.players.filter((player) =>
    `${player.handle} ${player.realName} ${player.team} ${player.country}`
      .toLowerCase()
      .includes(needle),
  ) ?? [];
  const data = openDota ? { ...openDota, teams, players } : null;
  const titleCount = teams.length > 0 || players.length > 0 ? 1 : 0;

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
        description="OpenDota currently supplies Dota 2 team rankings and pro-player aggregates. No cross-title stats are invented or filled with editorial fixtures."
        meta={[
          { label: "Teams", value: String(teams.length) },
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
        resultLabel={`${teams.length} teams · ${players.length} players in this view`}
      />

      <div className="wrap py-12 md:py-16">
        {data ? (
          <OpenDotaStatsPanel data={data} />
        ) : (
          <div className="border border-bone/15 bg-ink-2 p-8">
            <h2 className="display-lg">No stats feed for this title.</h2>
            <p className="mt-3 max-w-xl text-sm text-bone/55">
              The connected stats source currently covers Dota 2 only. No rows are
              shown for titles without a live provider.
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
