import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MatchCard } from "@/components/match-card";
import { PageHeader } from "@/components/page-header";
import { TeamBadge } from "@/components/team-badge";
import { titleById } from "@/data/catalogue";
import { getLiveBoard, getTeam } from "@/lib/content";
import type { Match, Team } from "@/lib/types";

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
  const resolved = await resolveTeam(id);
  if (!resolved) {
    return { title: "Team not found", robots: { index: false, follow: true } };
  }

  const { team } = resolved;
  const game = titleById.get(team.titleId);
  const description = `${team.name} — ${game?.name ?? team.titleId}, ${team.region}. Fixtures, results and form returned by connected providers.`;

  return {
    title: `${team.name} fixtures and results`,
    description,
    alternates: { canonical: `/teams/${team.id}` },
    openGraph: { title: `${team.name} · Avante Esports`, description },
  };
}

export default async function TeamPage({ params }: TeamPageProps) {
  const { id } = await params;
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
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
            <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
