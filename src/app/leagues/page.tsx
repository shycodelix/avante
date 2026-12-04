import type { Metadata } from "next";

import { DataFreshness } from "@/components/data-freshness";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { TournamentStandings } from "@/components/tournament-standings";
import { getLiveBoard, getTitles } from "@/lib/content";
import { getPandaScoreTournamentStandings } from "@/lib/esports/providers/pandascore-standings";
import { allowedValue, canonicalPath, openGraphBase, twitterBase } from "@/lib/site";
import { breadcrumbJsonLd } from "@/lib/structured-data";

interface LeaguesPageProps {
  searchParams: Promise<{ title?: string; q?: string }>;
}

export async function generateMetadata({ searchParams }: LeaguesPageProps): Promise<Metadata> {
  const params = await searchParams;
  const selectedTitle = allowedValue(params.title, getTitles().map((title) => title.id));
  const canonical = canonicalPath("/leagues", { title: selectedTitle });
  const card = {
    url: "/leagues/opengraph-image",
    alt: "Tournament standings — Avante Esports",
  };

  return {
    title: "Tournament standings",
    description:
      "Provider-published esports tournament tables by title. Event standings are kept separate from season circuit points.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical, "website", card),
    twitter: twitterBase(card),
  };
}

export const dynamic = "force-dynamic";

export default async function LeaguesPage({ searchParams }: LeaguesPageProps) {
  const params = await searchParams;
  const titles = getTitles();
  const titleId = allowedValue(params.title, titles.map((title) => title.id)) ?? "all";
  const needle = params.q?.trim().toLowerCase() ?? "";
  const board = await getLiveBoard();
  const standings = await getPandaScoreTournamentStandings(board.tournaments, titleId);
  const tables = standings.tables.flatMap((table) => {
    if (!needle) return [table];
    const eventMatches = `${table.tournamentName} ${table.titleId}`.toLowerCase().includes(needle);
    const rows = eventMatches
      ? table.rows
      : table.rows.filter((row) =>
          `${row.teamName} ${row.acronym ?? ""} ${row.location ?? ""}`.toLowerCase().includes(needle),
        );
    return rows.length > 0 ? [{ ...table, rows }] : [];
  });
  const data = {
    ...standings,
    tables,
    note:
      standings.tables.length > 0 && tables.length === 0 && needle
        ? "No tournament standings match this search."
        : standings.note,
  };
  const rowCount = tables.reduce((total, table) => total + table.rows.length, 0);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Leagues", path: "/leagues" },
            ]),
          ).replace(/</g, "\\u003c"),
        }}
      />
      <PageHeader
        label="Leagues"
        title={<>Tournament standings,<br />when providers publish them.</>}
        description="These are event-level rankings from PandaScore, not circuit-point tables; source ranks and ties are shown as published."
        meta={[
          { label: "Tables", value: String(tables.length) },
          { label: "Teams", value: String(rowCount) },
          { label: "Source", value: standings.configured ? "PandaScore" : "Not connected" },
        ]}
      >
        <DataFreshness board={board} className="mt-6" />
      </PageHeader>

      <FilterBar
        basePath="/leagues"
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
        current={{ title: titleId === "all" ? undefined : titleId, q: params.q }}
        searchPlaceholder="Search a tournament or team"
        resultLabel={`${rowCount} teams across ${tables.length} standings tables`}
      />

      <div className="wrap py-12 md:py-16">
        <TournamentStandings data={data} />
      </div>
    </>
  );
}
