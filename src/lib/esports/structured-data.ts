import type { ProTeam } from "@/lib/esports/types";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * SportsTeam JSON-LD for a roster page.
 *
 * Only fields the extractor actually observed are emitted: a player without a
 * real name is still a `Person` with their in-game name as `name`, and a source
 * without a country simply omits `nationality`. `memberOf` points at the same
 * organisation node the root layout publishes, so a crawler resolves one entity.
 */
export function sportsTeamJsonLd(team: ProTeam) {
  const canonical = `/teams/${team.slug}`;

  return {
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    "@id": `${absoluteUrl(canonical)}#team`,
    name: team.name,
    url: absoluteUrl(canonical),
    sport: team.game ?? "esports",
    ...(team.logoUrl ? { logo: team.logoUrl } : {}),
    ...(team.countryIso2 && team.countryIso2.length === 2
      ? { location: { "@type": "Place", addressCountry: team.countryIso2.toUpperCase() } }
      : {}),
    member: team.roster
      .filter((player) => player.status === "active" || player.status === "substitute")
      .map((player) => ({
        "@type": "Person",
        name: player.realName ?? player.ign,
        alternateName: player.ign,
        ...(player.role ? { jobTitle: player.role } : {}),
        ...(player.countryIso2 && player.countryIso2.length === 2
          ? { nationality: player.countryIso2.toUpperCase() }
          : {}),
        ...(player.profileUrl ? { url: player.profileUrl } : {}),
      })),
    ...(team.roster.some((player) => player.status === "coach")
      ? {
          coach: team.roster
            .filter((player) => player.status === "coach")
            .map((player) => ({
              "@type": "Person",
              name: player.realName ?? player.ign,
              alternateName: player.ign,
            })),
        }
      : {}),
    parentOrganization: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
    },
    // Provenance is part of the record: consumers can check the same page.
    ...(team.sources[0] ? { sameAs: [team.sources[0].url] } : {}),
  };
}
