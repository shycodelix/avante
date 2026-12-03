import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { CountryFlag } from "@/components/ui/country-flag";
import { activeRoster, getProTeams, staff, substitutes } from "@/lib/esports/sync";
import { formatDate } from "@/lib/format";
import { openGraphBase } from "@/lib/site";
import type { ProTeam } from "@/lib/esports/types";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Teams",
  description:
    "Live rosters extracted from public team profiles: active starters, substitutes and coaching staff, with the source and sync time for every listing.",
  alternates: { canonical: "/teams" },
  openGraph: openGraphBase("/teams"),
};

/**
 * Team mark.
 *
 * Many esports logos are near-black artwork built for a dark jersey. On this
 * surface a raw dark logo disappears, so every mark sits on a light plate with
 * padding. A team without a logo gets a monogram, never an empty frame.
 */
function TeamMark({ team, size = "md" }: { team: ProTeam; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-12 w-12" : "h-16 w-16";

  return (
    <span
      className={`${box} flex shrink-0 items-center justify-center border border-bone/15 bg-bone/95 p-1.5`}
    >
      {team.logoUrl ? (
        // Logos are hotlinked from the source CDN; they change rarely and a proxy
        // hop would cost a render per team page for no caching benefit.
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
          className="font-display text-[15px] font-extrabold tracking-[-0.04em] text-ink"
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
  );
}

export default async function TeamsPage() {
  const teams = await getProTeams();

  return (
    <div className="wrap py-16 md:py-24">
      <header className="max-w-2xl">
        <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-bone/55">
          <span className="h-1.5 w-1.5 bg-cobalt" aria-hidden />
          Teams
        </p>
        <h1 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.98] tracking-[-0.045em] text-bone">
          Rosters, as published
        </h1>
        <p className="mt-5 text-[13px] leading-relaxed text-bone/66">
          Every roster here is extracted from the team&apos;s public profile, not
          typed by hand. Starters, substitutes and staff are separated, and each
          page states its source and sync time. Nothing is invented to fill a
          column.
        </p>
      </header>

      {teams.length === 0 ? (
        <EmptyState
          className="mt-12"
          title="No verified rosters currently available"
          description="The roster sync could not reach a public team profile, and this site does not show a remembered or invented roster in its place. Team pages reappear as soon as a source answers."
          links={[
            { href: "/", label: "Back to the studio" },
            { href: "/#contact", label: "Contact the newsroom" },
          ]}
        />
      ) : (
        <ul className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((team) => {
            const starters = activeRoster(team);
            const bench = substitutes(team);
            const coaches = staff(team);

            return (
              <li key={team.slug}>
                <Link
                  href={`/teams/${team.slug}`}
                  className="group flex h-full flex-col border border-bone/10 bg-ink-2 p-5 transition-colors hover:border-bone/25"
                >
                  <div className="flex items-start gap-4">
                    <TeamMark team={team} />
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-[1.35rem] leading-none tracking-[-0.03em] text-bone">
                        {team.name}
                      </h2>
                      <p className="mt-2 flex items-center gap-2 text-[11px] text-bone/61">
                        <CountryFlag country={team.countryIso2} size={16} />
                        {team.game ? team.game.toUpperCase() : "Esports"}
                      </p>
                    </div>
                  </div>

                  <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-bone/10 pt-3 text-[10px] text-bone/57">
                    <div>
                      <dt>Active</dt>
                      <dd className="mt-0.5 font-display text-[13px] text-bone/82 tnum">
                        {starters.length}
                      </dd>
                    </div>
                    <div>
                      <dt>Subs</dt>
                      <dd className="mt-0.5 font-display text-[13px] text-bone/82 tnum">
                        {bench.length}
                      </dd>
                    </div>
                    <div>
                      <dt>Staff</dt>
                      <dd className="mt-0.5 font-display text-[13px] text-bone/82 tnum">
                        {coaches.length}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-auto pt-4 text-[10px] text-bone/52">
                    Synced {formatDate(team.updatedAt)} ·{" "}
                    {team.sources.map((source) => source.id.toUpperCase()).join(" / ")}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {teams.length > 0 && (
        <p className="mt-8 max-w-2xl text-[11px] leading-relaxed text-bone/52">
          Rosters change without announcement. A player listed as active here may
          already have moved; the source link on each team page is the record of
          what was published at sync time.
        </p>
      )}
    </div>
  );
}
