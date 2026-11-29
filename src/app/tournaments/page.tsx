import type { Metadata } from "next";
import Link from "next/link";

import { allowedValue, canonicalPath, openGraphBase } from "@/lib/site";

import { BracketSnapshot } from "@/components/bracket-snapshot";
import { DataFreshness } from "@/components/data-freshness";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { titleById } from "@/data/catalogue";
import { getLiveBoard, getTitles, getTournamentList } from "@/lib/content";
import { formatDateRange } from "@/lib/format";
import type { TitleId, Tournament, TournamentStatus } from "@/lib/types";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; status?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const canonical = canonicalPath("/tournaments", {
    title: allowedValue(params.title, getTitles().map((title) => title.id)),
    status: allowedValue(params.status, ["active", "upcoming", "completed"] as const),
  });

  return {
    title: "Tournaments & standings",
    description:
      "Active and upcoming circuits with bracket snapshots, match schedules and post-match results across League of Legends, VALORANT, CS2, Dota 2, Mobile Legends and Rocket League.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical),
  };
}

export const revalidate = 60;

interface TournamentsPageProps {
  searchParams: Promise<{ title?: string; status?: string }>;
}

function TournamentCard({ tournament }: { tournament: Tournament }) {
  const title = titleById.get(tournament.titleId);

  return (
    <article className="border border-bone/10 bg-ink-2">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-bone/10 p-5">
        <div className="min-w-0">
          <p className="text-[10px] text-bone/35">
            {title?.short} · {tournament.short} · {tournament.format}
          </p>
          <h2 className="mt-1.5 font-display text-[1.5rem] leading-tight tracking-[-0.03em] text-bone">
            {tournament.name}
          </h2>
          <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-bone/55">
            {tournament.summary}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <StatusBadge status={tournament.status} />
          <span className="text-[10px] text-bone/35 tnum">
            {formatDateRange(tournament.startsAt, tournament.endsAt)}
          </span>
        </div>
      </header>

      <div className="grid gap-5 p-5 md:grid-cols-[210px_1fr]">
        <dl className="space-y-2 text-[11px]">
          {[
            { label: "Prize pool", value: tournament.prizePool },
            { label: "Teams", value: String(tournament.teamCount) },
            { label: "Stage", value: tournament.stage },
            ...(tournament.venue ? [{ label: "Venue", value: tournament.venue }] : []),
            ...(tournament.stream ? [{ label: "Stream", value: tournament.stream }] : []),
          ].map((row) => (
            <div key={row.label} className="flex gap-2 border-b border-bone/5 pb-2 last:border-b-0">
              <dt className="w-[68px] shrink-0 text-bone/30">{row.label}</dt>
              <dd className="min-w-0 text-bone/65">{row.value}</dd>
            </div>
          ))}
        </dl>

        <BracketSnapshot tournament={tournament} />
      </div>
    </article>
  );
}

export default async function TournamentsPage({ searchParams }: TournamentsPageProps) {
  const params = await searchParams;
  const titleId = (params.title ?? "all") as TitleId | "all";
  const status = (params.status ?? "all") as TournamentStatus | "all";

  const [tournaments, titles, board] = await Promise.all([
    getTournamentList({ titleId, status }),
    Promise.resolve(getTitles()),
    getLiveBoard(),
  ]);

  const active = tournaments.filter((entry) => entry.status === "active");
  const upcoming = tournaments.filter((entry) => entry.status === "upcoming");
  const completed = tournaments.filter((entry) => entry.status === "completed");

  return (
    <>
      <PageHeader
        label="Tournaments"
        title={
          <>
            The circuit,
            <br />
            bracket first.
          </>
        }
        description="Active and upcoming circuits with a bracket snapshot that shows the slot as well as the score — including the rounds that have not been played yet. Schedules and results run on the same cached feed as the match board."
        meta={[
          { label: "Active", value: String(active.length) },
          { label: "Upcoming", value: String(upcoming.length) },
          { label: "Completed", value: String(completed.length) },
        ]}
      >
        <DataFreshness board={board} className="mt-6" />
      </PageHeader>

      <FilterBar
        basePath="/tournaments"
        groups={[
          {
            key: "title",
            label: "Title",
            options: [
              { value: "all", label: "All titles" },
              ...titles.map((title) => ({ value: title.id, label: title.short })),
            ],
          },
          {
            key: "status",
            label: "State",
            options: [
              { value: "all", label: "Everything" },
              { value: "active", label: "Active" },
              { value: "upcoming", label: "Upcoming" },
              { value: "completed", label: "Completed" },
            ],
          },
        ]}
        current={{ title: params.title, status: params.status }}
        searchPlaceholder="Search circuits"
        resultLabel={`${tournaments.length} circuits in this view`}
      />

      <div className="wrap py-12 md:py-16">
        {tournaments.length === 0 && (
          <div className="border border-bone/15 bg-ink-2 p-8">
            <h2 className="display-lg">No circuit matches that filter.</h2>
            <p className="mt-3 max-w-md text-sm text-bone/55">
              Nothing on the calendar for this title in this state. Try another
              filter, or start from the whole circuit.
            </p>
            <Link
              href="/tournaments"
              className="mt-6 inline-flex border-b border-bone/25 pb-1 text-[12px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
            >
              Show every circuit
            </Link>
          </div>
        )}

        {active.length > 0 && (
          <section className="mb-14">
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-live/30 pb-3">
              <h2 className="flex items-center gap-2 font-display text-xl tracking-[-0.02em]">
                <span className="h-2 w-2 rounded-full bg-live" aria-hidden />
                Running now
              </h2>
              <span className="text-[11px] text-bone/35">{active.length} live</span>
            </div>
            <div className="space-y-4">
              {active.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} />
              ))}
            </div>
          </section>
        )}

        {upcoming.length > 0 && (
          <section className="mb-14">
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-bone/15 pb-3">
              <h2 className="font-display text-xl tracking-[-0.02em]">Upcoming</h2>
              <span className="text-[11px] text-bone/35">{upcoming.length} scheduled</span>
            </div>
            <div className="space-y-4">
              {upcoming.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} />
              ))}
            </div>
          </section>
        )}

        {completed.length > 0 && (
          <section>
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-bone/15 pb-3">
              <h2 className="font-display text-xl tracking-[-0.02em]">Completed</h2>
              <span className="text-[11px] text-bone/35">{completed.length} archived</span>
            </div>
            <div className="space-y-4">
              {completed.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} />
              ))}
            </div>
          </section>
        )}

        <div className="mt-14 flex flex-wrap items-start justify-between gap-6 border-t border-bone/10 pt-6">
          <p className="max-w-2xl text-[11px] leading-relaxed text-bone/35">
            Tournament and bracket data is served through the cached esports layer
            (Liquipedia LPDB, PandaScore, OpenDota and VLR), with the curated
            schedule as the fallback whenever a provider is unavailable. Liquipedia
            content is CC-BY-SA and used with attribution.
          </p>
          <Link
            href="/stats"
            className="shrink-0 border-b border-bone/25 pb-1 text-[11px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
          >
            Team & player stats →
          </Link>
        </div>
      </div>
    </>
  );
}
