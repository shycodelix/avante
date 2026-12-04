import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { RosterGroup } from "@/components/player-card";
import { RosterDiffBanner } from "@/components/roster-diff-banner";
import { CountryFlag } from "@/components/ui/country-flag";
import { getMatches, getTeamOrFallback } from "@/lib/content";
import { frequentOpponents } from "@/lib/esports/opponents";
import { sportsTeamJsonLd } from "@/lib/esports/structured-data";
import {
  activeRoster,
  getProTeam,
  getProTeams,
  getRosterChange,
  staff,
  substitutes,
} from "@/lib/esports/sync";
import { breadcrumbJsonLd } from "@/lib/breadcrumbs";
import { formatDate } from "@/lib/format";
import { openGraphBase } from "@/lib/site";

export const revalidate = 3600;

export async function generateStaticParams() {
  const teams = await getProTeams();
  return teams.map((team) => ({ slug: team.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const team = await getProTeam(slug);

  if (!team) return { title: "Team not found" };

  const canonical = `/teams/${team.slug}`;
  const description = `${team.name} roster: ${activeRoster(team).length} active, ${substitutes(team).length} substitutes, ${staff(team).length} staff. Extracted from public team profiles and refreshed on a schedule.`;
  const base = openGraphBase(canonical);

  return {
    title: `${team.name} roster`,
    description,
    alternates: { canonical },
    openGraph: {
      ...base,
      title: `${team.name} roster`,
      description,
      // The synced roster card leads: a team link should unfurl with the lineup,
      // not the house card. The staff variant follows, and the brand card stays as
      // the final fallback for clients that reject the first image.
      images: [
        {
          url: `${canonical}/share/roster`,
          width: 1200,
          height: 630,
          alt: `${team.name} active roster`,
        },
        {
          url: `${canonical}/share/staff`,
          width: 1200,
          height: 630,
          alt: `${team.name} coaching staff`,
        },
        ...base.images,
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${team.name} roster`,
      description,
      images: [`${canonical}/share/roster`],
    },
  };
}

export default async function TeamPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const team = await getProTeam(slug);

  if (!team) {
    return (
      <div className="wrap py-16 md:py-24">
        <EmptyState
          title="This team is not in the live roster index"
          description="The tracked team list is configured on the server. Either this slug was never tracked, or the source has not answered yet — there is no cached roster to show."
          links={[
            { href: "/teams", label: "All teams" },
            { href: "/", label: "Back to the studio" },
          ]}
        />
      </div>
    );
  }

  const [change, matches] = await Promise.all([getRosterChange(team.slug), getMatches()]);
  const starters = activeRoster(team);
  const bench = substitutes(team);
  const coaches = staff(team);
  const source = team.sources[0];
  const opponents = frequentOpponents(team.name, matches, (id) => getTeamOrFallback(id).name);

  return (
    <div className="wrap py-16 md:py-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            sportsTeamJsonLd(team),
            breadcrumbJsonLd([
              { name: "Teams", path: "/teams" },
              { name: team.name, path: `/teams/${team.slug}` },
            ]),
          ]).replace(/</g, "\\u003c"),
        }}
      />
      <nav aria-label="Breadcrumb" className="text-[11px] text-bone/55">
        <Link href="/teams" className="underline decoration-bone/25 underline-offset-4 hover:text-bone/80">
          Teams
        </Link>
        <span aria-hidden className="px-2">
          /
        </span>
        <span className="text-bone/75">{team.name}</span>
      </nav>

      <header className="mt-8 flex flex-wrap items-start justify-between gap-6 border-b border-bone/15 pb-8">
        <div className="flex items-start gap-5">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center border border-bone/15 bg-bone/95 p-2">
            {team.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={team.logoUrl}
                alt={`${team.name} logo`}
                loading="eager"
                decoding="async"
                className="h-full w-full object-contain"
              />
            ) : (
              <span
                aria-hidden
                className="font-display text-[19px] font-extrabold tracking-[-0.04em] text-ink"
              >
                {team.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((word) => word[0])
                  .join("")
                  .toUpperCase()}
              </span>
            )}
          </span>

          <div>
            <h1 className="font-display text-[clamp(2rem,4.5vw,3.1rem)] leading-[0.98] tracking-[-0.045em] text-bone">
              {team.name}
            </h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-bone/61">
              <span className="flex items-center gap-2">
                <CountryFlag country={team.countryIso2} size={16} />
                {team.countryIso2 ? team.countryIso2.toUpperCase() : "Region unlisted"}
              </span>
              <span>{team.game ? team.game.toUpperCase() : "Esports"}</span>
              <span className="text-bone/45">Synced {formatDate(team.updatedAt)}</span>
            </p>
          </div>
        </div>

        {source && (
          <a
            href={source.url}
            rel="noreferrer noopener"
            target="_blank"
            className="inline-flex items-center gap-2 border border-bone/20 px-3 py-2 text-[11px] text-bone/75 transition-colors hover:border-bone/50 hover:text-bone"
          >
            Source: {source.id.toUpperCase()}
            <span aria-hidden>↗</span>
          </a>
        )}
      </header>

      <RosterDiffBanner change={change} syncedAt={team.updatedAt} />

      {team.roster.length === 0 ? (
        <EmptyState
          className="mt-10"
          title="No roster published by the source right now"
          description="The team page answered, but it did not list any players. Rather than show a remembered lineup, this page stays empty until the source publishes one."
          links={[
            { href: "/teams", label: "All teams" },
            { href: "/", label: "Back to the studio" },
          ]}
        />
      ) : (
        <>
          <RosterGroup
            title="Active roster"
            note="starters"
            players={starters}
            teamName={team.name}
            teamSlug={team.slug}
            eager
          />

          <RosterGroup
            title="Substitutes & inactive"
            note="bench, stand-ins and inactive players"
            players={bench}
            teamName={team.name}
            teamSlug={team.slug}
          />

          <RosterGroup
            title="Coaching & staff"
            note="coach, analyst and management"
            players={coaches}
            teamName={team.name}
            teamSlug={team.slug}
          />
        </>
      )}

      {opponents.length > 0 && (
        <section className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-bone/15 pb-3">
            <h2 className="font-display text-[1.25rem] tracking-[-0.03em] text-bone">
              Frequent opponents
            </h2>
            <span className="text-[10px] text-bone/55">
              derived from synced fixtures only
            </span>
          </div>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {opponents.map((opponent) => (
              <li key={opponent.teamId} className="border border-bone/10 bg-ink-2 p-4">
                <p className="truncate font-display text-[1.1rem] leading-tight tracking-[-0.03em] text-bone">
                  {opponent.name}
                </p>
                <p className="mt-2 text-[11px] text-bone/61 tnum">
                  {opponent.played} series · {opponent.wins}W–{opponent.losses}L
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-12 border-t border-bone/10 pt-5 text-[11px] leading-relaxed text-bone/52">
        <p>
          Roster data is extracted from public team profiles with a polite client
          and a hard timeout. Listings are cached and refreshed hourly; a failed
          fetch serves the last verified snapshot rather than an empty page.
        </p>
        <p className="mt-2">
          Machine-readable feed:{" "}
          <a
            href={`/api/teams/${team.slug}/roster`}
            className="text-bone/70 underline decoration-bone/25 underline-offset-4 hover:text-bone"
          >
            roster JSON
          </a>
          .
        </p>
        <p className="mt-2">
          Spotted something wrong?{" "}
          <a
            href="mailto:newsroom@avante.gg"
            className="text-bone/70 underline decoration-chrome decoration-2 underline-offset-4 hover:text-bone"
          >
            Tell the newsroom
          </a>
          .
        </p>
      </div>
    </div>
  );
}
