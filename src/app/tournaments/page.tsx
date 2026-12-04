import type { Metadata } from "next";
import Link from "next/link";

import { allowedValue, canonicalPath, openGraphBase, twitterBase } from "@/lib/site";

import { BracketSnapshot } from "@/components/bracket-snapshot";
import { DataFreshness } from "@/components/data-freshness";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { titleById } from "@/data/catalogue";
import { getLiveBoard, getTitles, getTournamentList } from "@/lib/content";
import { formatDateRange } from "@/lib/format";
import type { Tournament } from "@/lib/types";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; status?: string; q?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const canonical = canonicalPath("/tournaments", {
    title: allowedValue(params.title, getTitles().map((title) => title.id)),
    status: allowedValue(params.status, ["active", "upcoming", "completed"] as const),
  });

  const card = {
    url: "/tournaments/opengraph-image",
    alt: "Tournaments and brackets — Avante Esports",
  };

  return {
    title: "Tournaments & standings",
    description:
      "Tournament listings from connected esports providers. Coverage varies by title, and bracket details appear only when a source supplies them.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical, "website", card),
    twitter: twitterBase(card),
  };
}

export const dynamic = "force-dynamic";

const STATUSES = ["active", "upcoming", "completed"] as const;

interface TournamentsPageProps {
  searchParams: Promise<{ title?: string; status?: string; q?: string }>;
}

function TournamentCard({ tournament }: { tournament: Tournament }) {
  const title = titleById.get(tournament.titleId);

  return (
    <article className="border border-bone/10 bg-ink-2">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-bone/10 p-5">
        <div className="min-w-0">
          <p className="text-[10px] text-bone/35">
            {[title?.short, tournament.short, tournament.format].filter(Boolean).join(" · ")}
          </p>
          <h2 className="mt-1.5 font-display text-[1.5rem] leading-tight tracking-[-0.03em] text-bone">
            {tournament.name}
          </h2>
          {tournament.summary && (
            <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-bone/55">
              {tournament.summary}
            </p>
          )}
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
            ...(tournament.prizePool ? [{ label: "Prize pool", value: tournament.prizePool }] : []),
            ...(tournament.teamCount !== undefined
              ? [{ label: "Teams", value: String(tournament.teamCount) }]
              : []),
            ...(tournament.stage ? [{ label: "Stage", value: tournament.stage }] : []),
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
  // A hand-typed or stale URL falls back to the unfiltered circuit rather than
  // rendering an empty list that looks like a genuine empty result.
  const titleId = allowedValue(params.title, getTitles().map((title) => title.id)) ?? "all";
  const status = allowedValue(params.status, STATUSES) ?? "all";

  const [tournaments, titles, board] = await Promise.all([
    getTournamentList({ titleId, status }),
    Promise.resolve(getTitles()),
    getLiveBoard(),
  ]);

  // The circuits' own names are what a reader searches.
  const q = params.q ?? "";
  const needle = q.trim().toLowerCase();
  const listed = needle
    ? tournaments.filter((entry) =>
        `${entry.name} ${entry.summary ?? ""} ${titleById.get(entry.titleId)?.short ?? ""}`
          .toLowerCase()
          .includes(needle),
      )
    : tournaments;

  const active = listed.filter((entry) => entry.status === "active");
  const upcoming = listed.filter((entry) => entry.status === "upcoming");
  const completed = listed.filter((entry) => entry.status === "completed");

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
        description="Tournament records returned by connected providers. Bracket details appear only when a provider supplies them; coverage varies by title."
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
        current={{ title: params.title, status: params.status, q: params.q }}
        searchPlaceholder="Search circuits"
        resultLabel={
          q
            ? `${listed.length} results for “${q}”`
            : `${listed.length} circuits in this view`
        }
      />

      <div className="wrap py-12 md:py-16">
        {listed.length === 0 && (
          <div className="border border-bone/15 bg-ink-2 p-8">
            <h2 className="display-lg">No provider tournaments in this view.</h2>
            <p className="mt-3 max-w-md text-sm text-bone/55">
              Try another title or status filter. Provider coverage varies by
              title.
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
            <div className="card-grid-motion space-y-4">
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
            <div className="card-grid-motion space-y-4">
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
            <div className="card-grid-motion space-y-4">
              {completed.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} />
              ))}
            </div>
          </section>
        )}

        <div className="mt-14 flex flex-wrap items-start justify-between gap-6 border-t border-bone/10 pt-6">
          <p className="max-w-2xl text-[11px] leading-relaxed text-bone/35">
            Only tournaments returned by configured providers are listed. Brackets
            are shown when the source includes them; unavailable feeds do not fall
            back to editorial fixtures.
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
