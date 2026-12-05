import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { TeamBadge } from "@/components/team-badge";
import { titles } from "@/data/catalogue";
import { VALORANT_TEAM } from "@/data/valorant";
import { getLiveBoard, getTeams } from "@/lib/content";
import { getTeamProfiles } from "@/lib/esports/web-extractors";
import { openGraphBase, twitterBase } from "@/lib/site";
import type { Team, TitleId } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * A cold read of the extracted profiles waits behind each host's politeness
 * spacing, so the directory is given room rather than being cut off mid-fetch.
 * Warm reads come straight from the cache.
 */
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Teams — every roster on the board",
  description:
    "Every team this site can see: the curated catalogue, the ones connected providers return fixtures for, and the profiles read directly from public team pages.",
  alternates: { canonical: "/teams" },
  openGraph: openGraphBase("/teams"),
  twitter: twitterBase({ url: "/twitter-image", alt: "Every roster on the board — Avante Esports" }),
};

/**
 * The team directory.
 *
 * Extracted profiles come first, because those are read straight from each
 * team's own page. Provider teams follow inside each game — those are the ones
 * with fixtures — and the curated catalogue closes for the orgs it describes.
 * Nothing here invents a roster: a team appears only if an extractor read it, it
 * is in the catalogue, or it is on a board.
 */
export default async function TeamsPage() {
  const [board, extracted] = await Promise.all([getLiveBoard(), getTeamProfiles()]);
  const records = new Map(
    board.teamRecords.map((record) => [`${record.titleId}:${record.teamId}`, record]),
  );

  const byTitle = new Map<TitleId, Map<string, Team>>();
  const collect = (team: Team) => {
    const group = byTitle.get(team.titleId) ?? new Map<string, Team>();
    if (!group.has(team.id)) group.set(team.id, team);
    byTitle.set(team.titleId, group);
  };

  for (const match of [...board.live, ...board.upcoming, ...board.results]) {
    for (const side of [match.home, match.away]) {
      if (!side.name) continue;
      collect({
        id: side.teamId,
        name: side.name,
        short: side.short ?? side.name.slice(0, 3).toUpperCase(),
        titleId: match.titleId,
        region: "Global",
        accent: "#9c978b",
        logoUrl: side.logoUrl,
      });
    }
  }
  for (const team of getTeams()) collect(team);

  const groups = titles
    .map((title) => ({ title, teams: [...(byTitle.get(title.id)?.values() ?? [])] }))
    .filter((group) => group.teams.length > 0);
  const total = groups.reduce((sum, group) => sum + group.teams.length, 0);

  return (
    <>
      <PageHeader
        label="Teams"
        title={
          <>
            Every roster
            <br />
            on the board.
          </>
        }
        description="Teams from the curated catalogue, from the providers that return fixtures, and from the public team pages the extraction pipeline reads. A page lists the side's record and its matches; nothing on it is entered by hand."
        meta={[
          { label: "Teams", value: String(total) },
          { label: "Titles", value: String(groups.length) },
          { label: "Fetched", value: String(extracted.profiles.length) },
        ]}
      />

      <div className="wrap py-12 md:py-16">
        <Link
          href="/teams/avante-esports"
          className="group flex flex-wrap items-center justify-between gap-4 border border-cobalt/40 bg-cobalt/[0.06] px-5 py-4 transition-colors hover:border-cobalt"
        >
          <span className="min-w-0">
            <span className="block text-[10px] uppercase tracking-[0.12em] text-cobalt">
              VALORANT division
            </span>
            <span className="mt-1 block font-display text-[1.5rem] leading-none tracking-[-0.03em] text-bone">
              Avante Esports VALORANT
            </span>
            <span className="mt-1.5 block text-[11px] text-bone/55">
              VCT 2027 Pacific Kickoff · {VALORANT_TEAM.record.wins}–
              {VALORANT_TEAM.record.losses} · ranked #{VALORANT_TEAM.rank} in{" "}
              {VALORANT_TEAM.region}
            </span>
          </span>
          <span className="shrink-0 border border-bone/20 px-3 py-1.5 text-[11px] text-bone/80">
            Roster & results →
          </span>
        </Link>

        {extracted.profiles.length > 0 && (
          <section className="mt-12 first:mt-0">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-bone/10 pb-3">
              <h2 className="font-display text-[1.6rem] leading-none tracking-[-0.03em] text-bone">
                Read from public team pages
              </h2>
              <span className="text-[10px] text-bone/45">
                {extracted.profiles.length} auto-built{" "}
                {extracted.profiles.length === 1 ? "profile" : "profiles"}
              </span>
            </div>

            <ul className="card-grid-motion grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {extracted.profiles.map((profile) => {
                const badge: Team = {
                  id: profile.slug,
                  name: profile.name,
                  short: profile.tag ?? profile.name.slice(0, 3).toUpperCase(),
                  titleId: profile.game,
                  region: "Global",
                  accent: "#cbb776",
                  logoUrl: profile.logoUrl,
                  lightLogoUrl: profile.lightLogoUrl,
                };
                const game = titles.find((title) => title.id === profile.game);

                return (
                  <li key={profile.slug} className="border-b border-bone/10">
                    <Link
                      href={`/teams/${profile.slug}`}
                      className="group flex items-center justify-between gap-4 py-3 transition-colors hover:text-bone"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <TeamBadge team={badge} size="sm" />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] text-bone/85 transition-colors group-hover:text-bone">
                            {profile.name}
                          </span>
                          <span className="block truncate text-[10px] text-bone/45">
                            {game?.short ?? profile.game} ·{" "}
                            {profile.country ?? profile.region ?? "Region not published"} ·{" "}
                            {profile.players.length} players · {profile.staff.length} staff
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] text-bone/30 transition-transform group-hover:translate-x-0.5">
                        →
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <p className="mt-4 max-w-3xl text-[11px] leading-relaxed text-bone/55">
              Each profile is parsed from the team&apos;s own page on VLR.gg, Liquipedia
              or HLTV and rebuilt here; a field the page does not publish stays empty.
              Liquipedia content is used under CC BY-SA.
            </p>
          </section>
        )}

        {groups.length === 0 ? (
          <p className="border border-bone/10 px-4 py-6 text-[12px] text-bone/45">
            No teams are available right now. The catalogue and the provider board
            are both empty, and nothing is substituted for them.
          </p>
        ) : (
          groups.map(({ title, teams }) => (
            <section key={title.id} className="mt-12 first:mt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-bone/10 pb-3">
                <h2 className="font-display text-[1.6rem] leading-none tracking-[-0.03em] text-bone">
                  {title.name}
                </h2>
                <span className="text-[10px] text-bone/35">
                  {title.genre} · {teams.length}{" "}
                  {teams.length === 1 ? "team" : "teams"}
                </span>
              </div>

              <ul className="card-grid-motion grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
                {teams.map((team) => {
                  const record = records.get(`${team.titleId}:${team.id}`);
                  return (
                    <li key={team.id} className="border-b border-bone/10">
                      <Link
                        href={`/teams/${team.id}`}
                        className="group flex items-center justify-between gap-4 py-3 transition-colors hover:text-bone"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <TeamBadge team={team} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] text-bone/85 transition-colors group-hover:text-bone">
                              {team.name}
                            </span>
                            <span className="block text-[10px] text-bone/35">
                              {record
                                ? `${record.played} played · ${record.wins}–${record.losses}`
                                : team.region}
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 text-[10px] text-bone/25 transition-transform group-hover:translate-x-0.5">
                          →
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  );
}
