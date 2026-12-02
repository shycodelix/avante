import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CountryFlag } from "@/components/country-flag";
import { MatchCard } from "@/components/match-card";
import { PageHeader } from "@/components/page-header";
import { TeamBadge } from "@/components/team-badge";
import { titleById } from "@/data/catalogue";
import { getLiveBoard, getTeam } from "@/lib/content";
import { scrapeVlrTeam, type ScrapedTeam } from "@/lib/esports/web-scraper";
import { openGraphBase } from "@/lib/site";
import { sportsTeamJsonLd } from "@/lib/structured-data";
import type { Match, Team } from "@/lib/types";

import ValorantTeamPage from "@/app/teams/avante-esports/page";

interface TeamPageProps {
  params: Promise<{ id: string }>;
}

/** `/teams/vlr-25782` reads that team's public page instead of the board. */
const VLR_ID = /^vlr-(\d+)$/;

/** Avante's own VALORANT team number on VLR — the division page's same team. */
const AVANTE_VLR_ID = 25782;

function teamSocialMetadata(id: string, canonical: string, title: string, description: string) {
  const division = id === "avante-val" || id === `vlr-${AVANTE_VLR_ID}`;
  const cardUrl = division
    ? "/teams/avante-esports/opengraph-image"
    : `/teams/${encodeURIComponent(id)}/opengraph-image`;
  const alt = `${title} — Avante Esports team card`;

  return {
    openGraph: {
      ...openGraphBase(canonical),
      title,
      description,
      images: [{ url: cardUrl, width: 1200, height: 630, alt }],
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
      images: [{ url: cardUrl.replace("opengraph-image", "twitter-image"), alt }],
    },
  };
}

function initials(handle: string): string {
  const cleaned = handle.replace(/[^a-zA-Z0-9]/g, "");
  return (cleaned.slice(0, 2) || "AV").toUpperCase();
}

function ScrapedTeamPage({ team }: { team: ScrapedTeam }) {
  const people = [
    { label: "Players", entries: team.players },
    { label: "Staff", entries: team.staff },
  ].filter((group) => group.entries.length > 0);

  // The team number the source URL carries is the same one the route does, so
  // the schema names the page its canonical link does.
  const teamId = /\/team\/(\d+)/.exec(team.sourceUrl)?.[1];
  const structured = teamId
    ? sportsTeamJsonLd({
        name: team.name,
        path: `/teams/vlr-${teamId}`,
        country: team.country,
        description: `${team.name}${team.country ? ` (${team.country})` : ""}: ${team.players.length} players and ${team.staff.length} staff, read from the team's public VLR page.`,
        sameAs: [team.sourceUrl, ...team.socials.map((link) => link.href)],
        athletes: team.players.map((entry) => ({
          handle: entry.handle,
          fullName: entry.fullName,
          url: entry.vlrUrl,
        })),
        coaches: team.staff.map((entry) => ({
          handle: entry.handle,
          fullName: entry.fullName,
          role: entry.role,
          url: entry.vlrUrl,
        })),
      })
    : undefined;

  return (
    <>
      {structured && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structured).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <PageHeader
        label="Team"
        title={team.name}
        description={`Read from the team's public VLR page${team.country ? ` · ${team.country}` : ""}. The roster, staff and links are taken from that page; nothing is entered here by hand.`}
        meta={[
          { label: "Players", value: String(team.players.length) },
          { label: "Staff", value: String(team.staff.length) },
        ]}
      />

      <div className="wrap py-12 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-bone/10 pb-6">
          <div className="flex items-center gap-3">
            <span
              aria-hidden
              className="flex h-10 w-10 items-center justify-center border border-bone/15 bg-ink-3 font-display text-[13px] font-bold text-bone"
            >
              {initials(team.name)}
            </span>
            <div>
              <p className="text-[13px] text-bone">{team.name}</p>
              <p className="mt-0.5 text-[11px] text-bone/55">
                {team.country ?? "Country not published"} ·{" "}
                {team.players.length} players · {team.staff.length} staff
              </p>
            </div>
          </div>
          <a
            href={team.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="border border-bone/20 px-3 py-1.5 text-[11px] text-bone/80 transition-colors hover:border-cobalt hover:text-bone"
          >
            Source page →
          </a>
        </div>

        {team.socials.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[12px]">
            {team.socials.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                className="text-bone/70 underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
              >
                {link.label}
              </a>
            ))}
          </div>
        )}

        {people.map((group) => (
          <section key={group.label} className="mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="display-lg">{group.label}</h2>
              <span className="text-[10px] text-bone/45">
                {group.entries.length} listed on the source page
              </span>
            </div>

            <div className="card-grid-motion mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.entries.map((entry) => (
                <article
                  key={entry.vlrUrl}
                  className="border border-bone/10 bg-ink-2 p-5"
                >
                  <span
                    aria-hidden
                    className="flex h-10 w-10 items-center justify-center border border-cobalt/40 bg-cobalt/10 font-display text-[12px] font-bold text-bone"
                  >
                    {initials(entry.handle)}
                  </span>
                  <h3 className="mt-4 font-display text-[1.35rem] leading-none tracking-[-0.03em] text-bone">
                    {entry.handle}
                  </h3>
                  {entry.role && (
                    <p className="mt-1.5 text-[11px] text-cobalt">{entry.role}</p>
                  )}
                  <p className="mt-1.5 flex items-center gap-2 text-[11px] text-bone/50">
                    <CountryFlag country={entry.country} name={team.country} />
                    {entry.fullName ?? "Full name not on the source page"}
                  </p>
                  <a
                    href={entry.vlrUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex border-t border-bone/10 pt-3 text-[11px] text-bone/70 transition-colors hover:text-bone"
                  >
                    VLR profile →
                  </a>
                </article>
              ))}
            </div>
          </section>
        ))}

        <p className="mt-12 border-t border-bone/10 pt-5 text-[11px] leading-relaxed text-bone/45">
          Fixtures and results stay on the{" "}
          <a
            href={team.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
          >
            source page
          </a>
          ; this one reads the roster, staff and links only. A page whose markup
          changes yields nothing rather than a half-parsed team.
        </p>
      </div>
    </>
  );
}


interface TeamPageProps {
  params: Promise<{ id: string }>;
}

/**
 * Catalogue teams and provider teams are different ids for the same org, so a
 * fixture belongs to this team when either the id or the name matches. Without
 * the name check every catalogue team page would read "0 fixtures" while its
 * matches sat on the board under a provider id.
 */
function involves(match: Match, team: Team): boolean {
  const name = team.name.trim().toLowerCase();
  return [match.home, match.away].some(
    (side) =>
      side.teamId === team.id ||
      (side.name ?? "").trim().toLowerCase() === name,
  );
}

/**
 * Catalogue teams are known by id; provider teams are slug-ified from the source,
 * so their name and crest have to come from the board they appear on.
 */
async function resolveTeam(
  id: string,
): Promise<{ team: Team; board: Awaited<ReturnType<typeof getLiveBoard>> } | undefined> {
  const known = getTeam(id);
  const board = await getLiveBoard();
  if (known) return { team: known, board };

  const match = [...board.live, ...board.upcoming, ...board.results].find(
    (entry) => entry.home.teamId === id || entry.away.teamId === id,
  );
  if (!match) return undefined;

  const side = match.home.teamId === id ? match.home : match.away;
  const team: Team = {
    id,
    name: side.name ?? side.short ?? id,
    short: side.short ?? (side.name ?? id).slice(0, 3).toUpperCase(),
    // The title comes from the fixture, not a default: a provider team carries
    // no game of its own, and guessing one labelled a CS2 side "League of
    // Legends" and made its record lookup miss.
    titleId: match.titleId,
    region: "Global",
    accent: "#9c978b",
    logoUrl: side.logoUrl,
  };

  return { team, board };
}

export async function generateMetadata({ params }: TeamPageProps): Promise<Metadata> {
  const { id } = await params;

  if (id === "avante-val") {
    const title = "Avante Esports VALORANT — roster, results and ranking";
    const description =
      "Avante Esports' VALORANT division: the six-player roster, recent VCT Pacific Kickoff results, the VLR rating and the team's public profile.";
    return {
      title,
      description,
      alternates: { canonical: "/teams/avante-esports" },
      ...teamSocialMetadata(id, "/teams/avante-esports", title, description),
    };
  }

  const vlr = VLR_ID.exec(id);
  if (vlr) {
    const teamId = Number(vlr[1]);
    const scraped = await scrapeVlrTeam(teamId);
    if (!scraped) {
      return { title: "Team not found", robots: { index: false, follow: true } };
    }

    // Team 25782 is Avante's own VALORANT division, whose page is
    // /teams/avante-esports — pointing the canonical at this route would submit
    // one team to search engines twice under two URLs.
    if (teamId === AVANTE_VLR_ID) {
      const description = `${scraped.name} — the division's roster, staff and recent results, read from its public VLR page.`;
      const title = "Avante Esports VALORANT — roster, results and ranking";
      return {
        title,
        description,
        alternates: { canonical: "/teams/avante-esports" },
        ...teamSocialMetadata(id, "/teams/avante-esports", "Avante Esports VALORANT · roster and results", description),
      };
    }

    const description = `${scraped.name}${scraped.country ? ` — ${scraped.country}` : ""}: ${scraped.players.length} players and ${scraped.staff.length} staff, read from the team's public VLR page.`;
    const title = `${scraped.name} roster and profile`;
    return {
      title,
      description,
      alternates: { canonical: `/teams/${id}` },
      ...teamSocialMetadata(id, `/teams/${id}`, `${scraped.name} · Avante Esports`, description),
    };
  }

  const resolved = await resolveTeam(id);
  if (!resolved) {
    return { title: "Team not found", robots: { index: false, follow: true } };
  }

  const { team } = resolved;
  const game = titleById.get(team.titleId);
  const description = `${team.name} — ${game?.name ?? team.titleId}, ${team.region}. Fixtures, results and form returned by connected providers.`;

  const title = `${team.name} fixtures and results`;
  return {
    title,
    description,
    alternates: { canonical: `/teams/${team.id}` },
    ...teamSocialMetadata(id, `/teams/${team.id}`, `${team.name} · Avante Esports`, description),
  };
}

export default async function TeamPage({ params }: TeamPageProps) {
  const { id } = await params;

  // The catalogued VALORANT side is the same division as its own page. Without
  // this the palette's "Avante" row opened a stub with no roster at all.
  if (id === "avante-val") return <ValorantTeamPage />;

  const vlr = VLR_ID.exec(id);
  if (vlr) {
    const scraped = await scrapeVlrTeam(Number(vlr[1]));
    if (!scraped) notFound();
    return <ScrapedTeamPage team={scraped} />;
  }

  const resolved = await resolveTeam(id);
  if (!resolved) notFound();

  const { team, board } = resolved;
  const game = titleById.get(team.titleId);
  const record = board.teamRecords.find(
    (entry) => entry.teamId === team.id && entry.titleId === team.titleId,
  );

  const fixtures = [...board.live, ...board.upcoming]
    .filter((match) => involves(match, team))
    .slice(0, 12);
  const results = board.results
    .filter((match) => involves(match, team))
    .slice(0, 10);

  return (
    <>
      <PageHeader
        label="Team"
        title={team.name}
        description={`${game?.name ?? team.titleId} · ${team.region}. Fixtures, results and form come from connected providers; nothing is entered by hand.`}
        meta={[
          {
            label: "Record",
            value: record ? `${record.wins}–${record.losses}` : "—",
          },
          {
            label: "Matches",
            value: String(fixtures.length + results.length),
          },
        ]}
      />

      <div className="wrap py-12 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-bone/10 pb-6">
          <div className="flex items-center gap-3">
            <TeamBadge team={team} size="lg" />
            <div>
              <p className="text-[13px] text-bone">{team.name}</p>
              <p className="text-[11px] text-bone/40">
                {game?.short ?? team.titleId} · {team.region}
                {record ? ` · ${record.played} played` : ""}
              </p>
            </div>
          </div>
          <Link
            href={`/tournaments?title=${team.titleId}`}
            className="border border-bone/20 px-3 py-1.5 text-[11px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
          >
            {game?.short ?? "Title"} circuits →
          </Link>
        </div>

        <section className="mt-10">
          <h2 className="display-lg">Next up</h2>
          {fixtures.length === 0 ? (
            <p className="mt-3 max-w-2xl text-[12px] text-bone/45">
              No upcoming fixtures for this team right now. Coverage varies by title
              and comes from the providers; nothing is filled in here.
            </p>
          ) : (
            <div className="card-grid-motion mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {fixtures.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-12">
          <h2 className="display-lg">Results</h2>
          {results.length === 0 ? (
            <p className="mt-3 max-w-2xl text-[12px] text-bone/45">
              No results returned for this team yet. Provider result windows are
              capped, so older fixtures stay on the full board.
            </p>
          ) : (
            <div className="card-grid-motion mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {results.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          )}
        </section>

        <p className="mt-12 border-t border-bone/10 pt-5 text-[11px] text-bone/35">
          Full board at{" "}
          <Link
            href="/matches"
            className="underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
          >
            /matches
          </Link>
          . Team records are derived from scored results, never presented as
          official standings.
        </p>
      </div>
    </>
  );
}
