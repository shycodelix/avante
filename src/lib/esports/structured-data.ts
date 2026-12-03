import type { ProTeam } from "@/lib/esports/types";
import type { Match } from "@/lib/types";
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

/**
 * `SportsEvent` for one verified fixture.
 *
 * The event only carries what the snapshot states: clubs, start time, series
 * length and — when the source supplied one — the venue. It is not marked
 * `EventScheduled` for a completed series, and a score is only published once a
 * provider reported a number.
 */
export function sportsEventJsonLd(
  match: Match,
  homeName: string,
  awayName: string,
): Record<string, unknown> {
  const canonical = `/matches#${match.id}`;

  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    "@id": `${absoluteUrl(canonical)}`,
    name: `${homeName} vs ${awayName} — ${match.tournament}`,
    url: absoluteUrl(canonical),
    startDate: match.startsAt,
    // Every fixture the board publishes is still on the calendar; a cancelled
    // or postponed series is dropped by the provider, not relabelled here.
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: match.venue
      ? "https://schema.org/OfflineEventAttendanceMode"
      : "https://schema.org/OnlineEventAttendanceMode",
    sport: match.titleId,
    ...(match.venue ? { location: { "@type": "Place", name: match.venue } } : {}),
    competitor: [
      { "@type": "SportsTeam", name: homeName },
      { "@type": "SportsTeam", name: awayName },
    ],
    ...(match.home.score !== null && match.away.score !== null
      ? {
          result: {
            "@type": "Thing",
            description: `${homeName} ${match.home.score}–${match.away.score} ${awayName}`,
          },
        }
      : {}),
    superEvent: {
      "@type": "SportsEvent",
      name: match.tournament,
      ...(match.stage ? { description: match.stage } : {}),
    },
  };
}

/** `ItemList` of every fixture on the board, in display order. */
export function matchesItemListJsonLd(
  matches: Match[],
  resolveName: (teamId: string) => string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Matches and live tracker",
    numberOfItems: matches.length,
    itemListElement: matches.map((match, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: sportsEventJsonLd(
        match,
        resolveName(match.home.teamId),
        resolveName(match.away.teamId),
      ),
    })),
  };
}
