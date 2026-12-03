import type { Metadata } from "next";
import Link from "next/link";

import { allowedValue, canonicalPath, openGraphBase } from "@/lib/site";

import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { FreshnessBadge } from "@/components/freshness-badge";
import { MatchCard } from "@/components/match-card";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { TeamBadge } from "@/components/team-badge";
import { titleById } from "@/data/catalogue";
import { getMatches, getTeamOrFallback, getTitles } from "@/lib/content";
import { getEsportsFreshness } from "@/lib/esports/snapshot";
import { matchesItemListJsonLd } from "@/lib/esports/structured-data";
import { formatKickoff } from "@/lib/format";
import type { Match, MatchStatus, TitleId } from "@/lib/types";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; status?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const canonical = canonicalPath("/matches", {
    title: allowedValue(params.title, getTitles().map((title) => title.id)),
    status: allowedValue(params.status, ["live", "upcoming", "completed"] as const),
  });

  return {
    title: "Matches & live tracker",
    description:
      "Live scores, upcoming fixtures and recent results across League of Legends, VALORANT, CS2, Rocket League, Dota 2 and Tekken 8.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical),
  };
}

export const revalidate = 60;

interface MatchesPageProps {
  searchParams: Promise<{ title?: string; status?: string }>;
}

function ResultRow({ match }: { match: Match }) {
  const home = getTeamOrFallback(match.home.teamId);
  const away = getTeamOrFallback(match.away.teamId);
  const homeWon = (match.home.score ?? 0) > (match.away.score ?? 0);
  const title = titleById.get(match.titleId);

  return (
    <li className="grid grid-cols-1 gap-1.5 border-b border-bone/10 py-4 transition-colors hover:bg-bone/[0.02] md:grid-cols-[92px_1fr_1fr_auto] md:items-center md:gap-6">
      <span className="hidden text-[11px] text-bone/59 tnum md:block">
        {formatKickoff(match.startsAt)}
      </span>
      <span className="flex min-w-0 items-center gap-2.5">
        <TeamBadge team={home} size="sm" />
        <span className={`flex-1 text-[13px] leading-tight ${homeWon ? "text-bone" : "text-bone/63"}`}>
          {home.name}
        </span>
        <span className="font-display text-sm text-bone tnum">{match.home.score}</span>
      </span>
      <span className="flex min-w-0 items-center gap-2.5">
        <TeamBadge team={away} size="sm" />
        <span className={`flex-1 text-[13px] leading-tight ${homeWon ? "text-bone/63" : "text-bone"}`}>
          {away.name}
        </span>
        <span className="font-display text-sm text-bone/75 tnum">{match.away.score}</span>
      </span>
      <span className="hidden justify-self-end text-[10px] text-bone/57 md:block">
        {title?.short} · {match.tournament}
      </span>
    </li>
  );
}

export default async function MatchesPage({ searchParams }: MatchesPageProps) {
  const params = await searchParams;
  const titleId = (params.title ?? "all") as TitleId | "all";
  const status = (params.status ?? "all") as MatchStatus | "all";

  const [matches, titles, freshness] = await Promise.all([
    getMatches({ titleId, status }),
    Promise.resolve(getTitles()),
    getEsportsFreshness(),
  ]);

  const live = matches.filter((match) => match.status === "live");
  const upcoming = matches.filter((match) => match.status === "upcoming");
  const results = matches.filter((match) => match.status === "completed");
  const filtered = status !== "all";

  return (
    <>
      {matches.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              matchesItemListJsonLd(matches, (id) => getTeamOrFallback(id).name),
            ).replace(/</g, "\\u003c"),
          }}
        />
      )}

      <PageHeader
        label="Matches"
        title={
          <>
            The board,
            <br />
            as it happens.
          </>
        }
        description="Live scores, the next fixtures on the calendar, and results with the series context that matters. Times are PHT; all six titles share one board."
        meta={[
          { label: "Live", value: String(live.length) },
          { label: "Fixtures", value: String(matches.length) },
        ]}
      />

      {live.length > 0 && (
        <div className="border-y border-live/25 bg-live/[0.05]">
          <div className="wrap flex items-center gap-4 overflow-x-auto py-2.5">
            <span className="flex shrink-0 items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-live-text">
              <span className="live-breath h-1.5 w-1.5 rounded-full bg-live" aria-hidden />
              Live now
            </span>
            <span className="sr-only">
              {live.length} series in progress. Times are PHT.
            </span>
            {live.map((match) => {
              const home = getTeamOrFallback(match.home.teamId);
              const away = getTeamOrFallback(match.away.teamId);
              return (
                <span
                  key={match.id}
                  className="flex shrink-0 items-center gap-2 border-l border-bone/10 pl-4 text-[11px] text-bone/70"
                >
                  <span>{home.short}</span>
                  <span className="font-display text-bone tnum">
                    {match.home.score ?? "–"}
                  </span>
                  <span className="text-bone/45">:</span>
                  <span className="font-display text-bone tnum">
                    {match.away.score ?? "–"}
                  </span>
                  <span>{away.short}</span>
                  <span className="max-w-[150px] truncate text-[10px] text-bone/45">
                    {match.tournament} · {match.stage}
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      <FilterBar
        basePath="/matches"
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
              { value: "live", label: "Live" },
              { value: "upcoming", label: "Upcoming" },
              { value: "completed", label: "Results" },
            ],
          },
        ]}
        current={{ title: params.title, status: params.status }}
        searchPlaceholder="Search matches"
        resultLabel={`${matches.length} fixtures in view`}
      />

      <div className="wrap py-12 md:py-16">
        {matches.length === 0 && (
          <EmptyState
            title="No verified fixtures currently available"
            description="Scores and schedules come from the configured scores provider. Nothing is scheduled, so nothing is shown — no seeded fixtures stand in for it."
            links={[
              { href: "/", label: "Back to the studio" },
              { href: "/teams", label: "Rosters" },
            ]}
          />
        )}

        {live.length > 0 && (
          <section className="mb-16">
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-live/30 pb-3">
              <h2 className="flex items-center gap-2 font-display text-xl tracking-[-0.02em]">
                <span className="h-2 w-2 rounded-full bg-live" aria-hidden />
                On air now
              </h2>
              <span className="text-[11px] text-bone/57">
                {live.length} broadcast{live.length > 1 ? "s" : ""}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {live.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          </section>
        )}

        {upcoming.length > 0 && (
          <section className={live.length > 0 ? "" : "mb-16"}>
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-bone/15 pb-3">
              <h2 className="font-display text-xl tracking-[-0.02em]">Upcoming</h2>
              <span className="text-[11px] text-bone/57">{upcoming.length} scheduled</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {upcoming.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          </section>
        )}

        {results.length > 0 && (
          <section className={upcoming.length > 0 || live.length > 0 ? "mt-16" : ""}>
            <div className="mb-3 flex items-center justify-between gap-4 border-b border-bone/15 pb-3">
              <h2 className="font-display text-xl tracking-[-0.02em]">Results</h2>
              <span className="text-[11px] text-bone/57">Newest first</span>
            </div>
            <ul>
              {results.map((match) => (
                <ResultRow key={match.id} match={match} />
              ))}
            </ul>
          </section>
        )}

        {filtered && matches.length > 0 && (
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <StatusBadge status={status} />
            <span className="text-[11px] text-bone/57">
              Filtered view · clear it on the bar above
            </span>
          </div>
        )}

        <div className="mt-14 grid gap-6 border-t border-bone/10 pt-6 md:grid-cols-[1fr_auto] md:items-center">
          <p className="max-w-xl text-[11px] leading-relaxed text-bone/57">
            Fixtures are gathered from every configured provider, merged and
            deduplicated in the aggregation layer, and served from cache with the
            provider&apos;s own start time and series score. Times are shown in PHT.
          </p>
          <div className="flex flex-col items-start gap-2 text-[11px] text-bone/57 md:items-end">
            <FreshnessBadge
              fetchedAt={freshness.fetchedAt}
              stale={freshness.stale}
              degraded={freshness.degraded}
              source={freshness.source}
            />
            <span>
              {new Set(matches.map((match) => match.titleId)).size} titles · times in PHT
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
