import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { VALORANT_RESULTS, VALORANT_ROSTER, VALORANT_STAFF, VALORANT_TEAM } from "@/data/valorant";
import { openGraphBase } from "@/lib/site";

export const metadata: Metadata = {
  title: "Avante Esports VALORANT — roster, results and ranking",
  description:
    "Avante Esports' VALORANT division: the six-player roster, recent VCT Pacific Kickoff results, the VLR rating and the team's public profile.",
  alternates: { canonical: "/teams/avante-esports" },
  openGraph: {
    ...openGraphBase("/teams/avante-esports"),
    title: "Avante Esports VALORANT · roster and results",
    description:
      "The roster, the recent VCT Pacific Kickoff results and the team's VLR profile, in one place.",
  },
};

function initials(handle: string): string {
  const cleaned = handle.replace(/[^a-zA-Z0-9]/g, "");
  return (cleaned.slice(0, 2) || "AV").toUpperCase();
}

export default function ValorantTeamPage() {
  const team = VALORANT_TEAM;
  const record = `${team.record.wins}–${team.record.losses}`;
  const wins = VALORANT_RESULTS.filter((result) => result.won).length;

  return (
    <>
      <PageHeader
        label="VALORANT"
        title={team.name}
        description={`${team.division} · ${team.region}. The roster and every result below come from the team's public VLR profile; nothing here is entered by hand.`}
        meta={[
          { label: "Rank", value: `#${team.rank} ${team.region}` },
          { label: "Rating", value: String(team.rating) },
          { label: "Record", value: record },
        ]}
      />

      <div className="wrap py-12 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-5 border-b border-bone/10 pb-6">
          <div>
            <p className="text-[13px] text-bone">
              {team.division} · {team.country}
            </p>
            <p className="mt-1 text-[11px] text-bone/55">
              {team.region} · VCT 2027 Pacific Kickoff · {wins}W{" "}
              {VALORANT_RESULTS.length - wins}L in the five most recent series
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <a
              href={team.vlrUrl}
              target="_blank"
              rel="noreferrer"
              className="border border-bone/20 px-3 py-1.5 text-bone/80 transition-colors hover:border-cobalt hover:text-bone"
            >
              VLR.gg profile →
            </a>
            <a
              href={team.driveUrl}
              target="_blank"
              rel="noreferrer"
              className="border border-bone/20 px-3 py-1.5 text-bone/80 transition-colors hover:border-cobalt hover:text-bone"
            >
              Brand & portrait assets →
            </a>
            <Link
              href="/about"
              className="border border-bone/20 px-3 py-1.5 text-bone/70 transition-colors hover:border-bone/45 hover:text-bone"
            >
              The division on /about
            </Link>
          </div>
        </div>

        <section className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="display-lg">The roster</h2>
            <a
              href={team.playerPhotosUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-bone/65 underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
            >
              Player photos →
            </a>
            <span className="text-[10px] text-bone/45">
              {VALORANT_ROSTER.length} players · VLR team {team.vlrTeamId}
            </span>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {VALORANT_ROSTER.map((player) => (
              <article
                key={player.handle}
                className="border border-bone/10 bg-ink-2 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    aria-hidden
                    className="flex h-11 w-11 shrink-0 items-center justify-center border border-cobalt/40 bg-cobalt/10 font-display text-[13px] font-bold text-bone"
                  >
                    {initials(player.handle)}
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.1em] text-bone/45">
                    {player.country}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-[1.5rem] leading-none tracking-[-0.03em] text-bone">
                  {player.handle}
                </h3>
                <p className="mt-1.5 text-[11px] text-bone/55">
                  {player.fullName ?? "Full name not published"}
                </p>
                <a
                  href={player.vlrUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex border-t border-bone/10 pt-3 text-[11px] text-bone/70 transition-colors hover:text-bone"
                >
                  VLR profile →
                </a>
              </article>
            ))}
          </div>

          <p className="mt-6 max-w-2xl text-[11px] leading-relaxed text-bone/45">
            Portraits come from the official Drive folder; until those files are
            copied in, a player shows a monogram. Roles and the coaching staff are
            not published on the public profile, so they are left out rather than
            filled in.
          </p>
        </section>

        <section className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="display-lg">Coaching & management</h2>
            <a
              href={team.staffPhotosUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-bone/65 underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
            >
              Staff photos →
            </a>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {VALORANT_STAFF.map((member) => (
              <article
                key={member.handle}
                className="border border-bone/10 bg-ink-2 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[10px] uppercase tracking-[0.1em] text-cobalt">
                    Staff
                  </span>
                  <span className="text-[10px] tracking-[0.1em] text-bone/45">
                    {member.country}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-[1.4rem] leading-none tracking-[-0.03em] text-bone">
                  {member.handle}
                </h3>
                <p className="mt-1.5 text-[11px] text-bone/60">{member.role}</p>
                <p className="mt-1 text-[11px] text-bone/45">
                  {member.fullName ?? "Full name not published"}
                </p>
                {member.vlrUrl && (
                  <a
                    href={member.vlrUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex border-t border-bone/10 pt-3 text-[11px] text-bone/70 transition-colors hover:text-bone"
                  >
                    VLR profile →
                  </a>
                )}
              </article>
            ))}
          </div>

          <p className="mt-5 max-w-2xl text-[11px] leading-relaxed text-bone/45">
            The coaching and management line comes from the official Drive folder
            and the public VLR profiles. Player and staff portraits are filed in
            the two folders linked above; until those files are copied into the
            site, each person shows a monogram.
          </p>
        </section>

        <section className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="display-lg">Recent results</h2>
            <span className="text-[10px] text-bone/45">Newest first · VCT 2027 Pacific Kickoff</span>
          </div>

          <div className="mt-6 border-t border-bone/10">
            {VALORANT_RESULTS.map((result) => (
              <div
                key={`${result.date}-${result.opponent}`}
                className="grid gap-2 border-b border-bone/10 py-4 md:grid-cols-[110px_1fr_auto] md:items-center md:gap-6"
              >
                <span className="text-[11px] text-bone/55 tnum">{result.date}</span>
                <span>
                  <span className="block text-[13px] text-bone">
                    {result.won ? "Win" : "Loss"} vs {result.opponent}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-bone/50">
                    {result.stage} · {result.map}
                  </span>
                </span>
                <span className="flex items-center gap-3 justify-self-start text-[13px] md:justify-self-end">
                  <span className={result.won ? "text-bone" : "text-bone/60"}>
                    {result.series}
                  </span>
                  <span className="text-[11px] text-bone/45 tnum">({result.mapScore})</span>
                </span>
              </div>
            ))}
          </div>

          <p className="mt-6 text-[11px] text-bone/45">
            Source:{" "}
            <a
              href={team.vlrUrl}
              target="_blank"
              rel="noreferrer"
              className="underline decoration-bone/30 underline-offset-4 transition-colors hover:text-bone"
            >
              VLR.gg
            </a>
            . Older series stay on the profile.
          </p>
        </section>
      </div>
    </>
  );
}
