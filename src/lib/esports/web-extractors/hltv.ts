import {
  absoluteUrl,
  fetchText,
  firstMatch,
  firstRaw,
  metaContent,
  slugify,
  text,
} from "./fetch";
import {
  staffDepartment,
  type ExtractedPlayer,
  type ExtractedStaff,
  type TeamProfile,
  type TeamSocial,
  type TeamTarget,
} from "./types";

/**
 * HLTV team pages, for Counter-Strike.
 *
 * HLTV serves the roster as a row of portrait cards and the staff below it. Its
 * markup is stable for long stretches but its edge is hostile to non-browser
 * clients, so this parser is narrow on purpose: it reads the profile block, the
 * player anchors and the staff markers, and returns `undefined` rather than a
 * guess when the page did not arrive. A blocked read is reported through the
 * extractor health, not papered over.
 */

const ATTRIBUTION = "HLTV.org";

const SOURCE_HOST = "https://www.hltv.org";

const SOCIAL_LABELS: { pattern: RegExp; label: string }[] = [
  { pattern: /(?:twitter|x)\.com/i, label: "X" },
  { pattern: /facebook\.com/i, label: "Facebook" },
  { pattern: /instagram\.com/i, label: "Instagram" },
  { pattern: /youtube\.com/i, label: "YouTube" },
  { pattern: /twitch\.tv/i, label: "Twitch" },
];

/** `<img class="teamlogo" src="…">` with the attributes in either order. */
function logoOf(html: string): string | undefined {
  const tag = /<img[^>]*>/gi;
  let match = tag.exec(html);
  while (match) {
    const raw = match[0];
    if (/teamlogo/i.test(raw)) {
      const src = /src=["']([^"']+)["']/i.exec(raw)?.[1];
      const resolved = absoluteUrl(src, SOURCE_HOST);
      if (resolved) return resolved;
    }
    match = tag.exec(html);
  }
  return undefined;
}

/** The country beside the team name, from the flag's own alt or title. */
function countryOf(html: string): string | undefined {
  const blockAt = html.search(/profile-team-info|team-country/i);
  const scope = blockAt >= 0 ? html.slice(blockAt, blockAt + 2_000) : html;
  const flagTag = /<img[^>]*class=["'][^"']*flag[^"']*["'][^>]*>/i.exec(scope)?.[0];
  if (!flagTag) return undefined;
  return (
    /title=["']([^"']+)["']/i.exec(flagTag)?.[1] ??
    /alt=["']([^"']+)["']/i.exec(flagTag)?.[1]
  );
}

function socialsOf(html: string): TeamSocial[] {
  const found: TeamSocial[] = [];
  const seen = new Set<string>();

  for (const { pattern, label } of SOCIAL_LABELS) {
    const anchor = new RegExp(
      `<a[^>]+href=["'](https?://[^"']*${pattern.source}[^"']*)["']`,
      "i",
    ).exec(html);
    const href = anchor?.[1];
    if (!href || seen.has(href)) continue;
    seen.add(href);
    found.push({ label, href });
  }

  return found;
}

interface PersonAnchor {
  id: string;
  handle: string;
  profileUrl: string;
  photoUrl?: string;
  flag?: string;
}

const PLAYER_ANCHOR_SOURCE =
  /<a[^>]+href=["'](\/player\/(\d+)\/([a-z0-9_-]+)[^"']*)["'][^>]*>([\s\S]{0,400}?)<\/a>/.source;

function peopleIn(scope: string): PersonAnchor[] {
  const people: PersonAnchor[] = [];
  const seen = new Set<string>();
  // A fresh pattern per call: a shared global regex carries `lastIndex` between
  // readers, which silently skipped the first player of the next block.
  const pattern = new RegExp(PLAYER_ANCHOR_SOURCE, "gi");

  let match = pattern.exec(scope);
  while (match) {
    const href = match[1] ?? "";
    const id = match[2] ?? "";
    const slug = match[3] ?? "";
    const inner = match[4] ?? "";

    if (id && !seen.has(id)) {
      seen.add(id);

      const photo = /<img[^>]+src=["']([^"']+)["']/i.exec(inner)?.[1];
      const flagTag = /<img[^>]*class=["'][^"']*flag[^"']*["'][^>]*>/i.exec(inner)?.[0];
      const flagText = flagTag
        ? (/alt=["']([A-Za-z]{2})["']/i.exec(flagTag)?.[1] ??
          /title=["']([^"']+)["']/i.exec(flagTag)?.[1])
        : undefined;
      const nickname =
        text(inner) ||
        /title=["']([^"']+)["']/i.exec(match[0])?.[1] ||
        slug.replace(/-/g, " ");

      people.push({
        id,
        handle: nickname.split(" ")[0] ?? slug,
        profileUrl: `${SOURCE_HOST}${href.startsWith("/") ? href : `/${href}`}`,
        photoUrl: absoluteUrl(photo, SOURCE_HOST),
        flag: flagText && /^[a-z]{2}$/i.test(flagText) ? flagText.toUpperCase() : undefined,
      });
    }

    match = pattern.exec(scope);
  }

  return people;
}

/**
 * Staff shown under a role heading.
 *
 * HLTV prints "Coach", "Analyst" and "Manager" as small headings above a row of
 * people, so the marker and the anchors that follow it are what identify the
 * department. The window is capped so a page with no staff block finds nothing
 * rather than the next section's players.
 */
function staffNear(html: string, marker: RegExp, window = 2_400): ExtractedStaff[] {
  const staff: ExtractedStaff[] = [];
  const heading = new RegExp(marker.source, "gi");
  let match = heading.exec(html);

  while (match) {
    const scope = html.slice(match.index, match.index + window);
    for (const person of peopleIn(scope)) {
      staff.push({
        handle: person.handle,
        role: match[0].replace(/\b\w/g, (letter) => letter.toUpperCase()),
        department: staffDepartment(match[0], "staff"),
        flag: person.flag,
        photoUrl: person.photoUrl,
        profileUrl: person.profileUrl,
      });
    }
    match = heading.exec(html);
  }

  return staff;
}

export async function extractHltvTeam(target: TeamTarget): Promise<TeamProfile | undefined> {
  const html = await fetchText(target.url, 10_800);
  if (!html) return undefined;

  const name =
    firstMatch(html, /<h1[^>]*class=["'][^"']*profile-team-name[^"']*["'][^>]*>([\s\S]*?)<\/h1>/i) ??
    metaContent(html, "og:title")?.replace(/\s*[|:].*$/, "");
  if (!name) return undefined;

  const country = countryOf(html);
  const rosterAt = html.search(/bodyshot-team|team-roster|profile-team-roster/i);
  const roster = peopleIn(rosterAt >= 0 ? html.slice(rosterAt, rosterAt + 24_000) : html);

  const players: ExtractedPlayer[] = roster.map((person) => ({
    ign: person.handle,
    flag: person.flag,
    photoUrl: person.photoUrl,
    isStarter: true,
    profileUrl: person.profileUrl,
  }));

  const seenStaff = new Set<string>();
  const staff = [
    ...staffNear(html, />\s*Coach\s*</),
    ...staffNear(html, />\s*Analyst\s*</),
    ...staffNear(html, />\s*Manager\s*</),
  ].filter((member) => {
    const key = member.handle.toLowerCase();
    if (seenStaff.has(key)) return false;
    seenStaff.add(key);
    return true;
  });

  const teamId = /\/team\/(\d+)\//.exec(target.url)?.[1];
  const slug =
    target.slug ??
    firstRaw(target.url, /\/team\/\d+\/([a-z0-9-]+)/i) ??
    slugify(name);

  return {
    slug,
    name,
    game: target.game,
    country,
    logoUrl: logoOf(html),
    socials: socialsOf(html),
    players,
    staff,
    source: "hltv",
    sourceUrl: teamId ? `${SOURCE_HOST}/team/${teamId}/${slug}` : target.url,
    attribution: ATTRIBUTION,
    fetchedAt: new Date().toISOString(),
  };
}
