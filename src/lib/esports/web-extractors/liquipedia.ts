import type { TitleId } from "@/lib/types";

import { fetchJsonDocument, lastSegment, slugify, text } from "./fetch";
import { titleIdForWiki } from "./targets";
import {
  staffDepartment,
  type ExtractedPlayer,
  type ExtractedStaff,
  type TeamProfile,
  type TeamSocial,
  type TeamTarget,
} from "./types";

/**
 * Liquipedia, read through its MediaWiki action API.
 *
 * The account-level LPDB v3 key covers tournaments; a team page needs none, so
 * the page's wikitext is fetched directly (`action=parse&prop=wikitext`). That
 * is the same content a reader sees, under the wiki's CC BY-SA terms — which is
 * why every profile built here carries an attribution string the view prints.
 *
 * The wikitext is parsed tolerantly. Infobox fields and roster templates are
 * read by name, a page whose template was renamed yields fewer fields rather
 * than a wrong one, and nothing is invented to fill a gap.
 */

const ATTRIBUTION = "Liquipedia (CC BY-SA 3.0)";

/** Roster and staff templates across the game wikis. */
const PEOPLE_TEMPLATES = new Set([
  "player",
  "squad player",
  "team player",
  "coach",
  "manager",
  "analyst",
  "staff",
  "team staff",
  "person",
]);

interface Template {
  name: string;
  body: string;
}

/** The whole `{{…}}` block starting at `start`, braces balanced. */
function templateAt(source: string, start: number): string | undefined {
  let depth = 0;
  let index = start;

  while (index < source.length - 1) {
    const pair = source.slice(index, index + 2);

    if (pair === "{{") {
      depth += 1;
      index += 2;
      continue;
    }

    if (pair === "}}") {
      depth -= 1;
      index += 2;
      if (depth === 0) return source.slice(start, index);
      if (depth < 0) return undefined;
      continue;
    }

    index += 1;
  }

  return undefined;
}

function collectTemplates(source: string, names: Set<string>): Template[] {
  const found: Template[] = [];
  let index = source.indexOf("{{");

  while (index >= 0) {
    const block = templateAt(source, index);
    if (!block) {
      index = source.indexOf("{{", index + 2);
      continue;
    }

    const name = block.slice(2).split(/[|\n}]/)[0]?.trim().toLowerCase() ?? "";
    if (names.has(name)) found.push({ name, body: block });

    index = source.indexOf("{{", index + block.length);
  }

  return found;
}

/** Split on a single character while respecting `{{…}}` and `[[…]]` nesting. */
function splitTop(source: string, separator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let links = 0;
  let current = "";

  for (let index = 0; index < source.length; index += 1) {
    const pair = source.slice(index, index + 2);

    if (pair === "{{") {
      depth += 1;
      current += pair;
      index += 1;
      continue;
    }
    if (pair === "}}") {
      depth = Math.max(0, depth - 1);
      current += pair;
      index += 1;
      continue;
    }
    if (pair === "[[") {
      links += 1;
      current += pair;
      index += 1;
      continue;
    }
    if (pair === "]]") {
      links = Math.max(0, links - 1);
      current += pair;
      index += 1;
      continue;
    }

    if (source[index] === separator && depth === 0 && links === 0) {
      parts.push(current);
      current = "";
      continue;
    }

    current += source[index];
  }

  parts.push(current);
  return parts;
}

function templateParams(body: string): Record<string, string> {
  const inner = body.slice(2, -2);
  const params: Record<string, string> = {};

  for (const part of splitTop(inner, "|").slice(1)) {
    const equals = part.indexOf("=");
    if (equals < 0) continue;

    const key = part.slice(0, equals).trim().toLowerCase();
    const value = part.slice(equals + 1).trim();
    if (!key || !value || params[key] !== undefined) continue;

    params[key] = value;
  }

  return params;
}

/** Wiki markup to a plain value: refs and templates dropped, links unwrapped. */
function displayValue(value: string | undefined): string | undefined {
  if (!value) return undefined;

  const withoutRefs = value
    .replace(/<ref[\s\S]*?<\/ref>/gi, " ")
    .replace(/<ref[^>]*\/>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");

  const linked = withoutRefs.replace(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
    (_match, target: string, label?: string) => label ?? target,
  );

  const flattened = linked.replace(/\{\{([^{}]*)\}\}/g, (_match, inner: string) => {
    const pieces = inner.split("|");
    return pieces.at(-1) ?? "";
  });

  return text(flattened) || undefined;
}

function flagOf(value: string | undefined): string | undefined {
  const raw = value?.trim();
  if (!raw || !/^[a-zA-Z]{2,3}$/.test(raw)) return undefined;
  // Liquipedia writes the two-letter code lowercase; a three-letter alias
  // (phi, kor) is not an ISO alpha-2 code and is left out rather than guessed.
  return raw.length === 2 ? raw.toUpperCase() : undefined;
}

const COUNTRY_ALIASES: Record<string, string> = {
  philippines: "PH",
  "philippines ": "PH",
  indonesia: "ID",
  malaysia: "MY",
  thailand: "TH",
  singapore: "SG",
  vietnam: "VN",
  japan: "JP",
  "south korea": "KR",
  korea: "KR",
  china: "CN",
  "united states": "US",
  canada: "CA",
  brazil: "BR",
  sweden: "SE",
  denmark: "DK",
  finland: "FI",
  poland: "PL",
  france: "FR",
  germany: "DE",
  "united kingdom": "GB",
  spain: "ES",
  portugal: "PT",
  russia: "RU",
  ukraine: "UA",
  turkey: "TR",
  australia: "AU",
  india: "IN",
  taiwan: "TW",
};

function countryCode(country: string | undefined): string | undefined {
  if (!country) return undefined;
  return COUNTRY_ALIASES[country.trim().toLowerCase()];
}

/**
 * A Liquipedia image field as a servable URL.
 *
 * The infobox and the roster templates publish a file name — `Paper_Rex_allmode.png`,
 * or a `[[File:…]]` link — never an address, so passing it to `absoluteUrl` left
 * every Liquipedia crest and portrait empty. `Special:FilePath` is the wiki's own
 * redirect to the file, which is why it is used rather than a hashed upload path
 * that a re-upload would change. A field that is already a URL is kept as it is.
 */
function fileUrl(value: string | undefined, wiki: string): string | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;

  const name = raw.replace(/^(?:file|image)\s*:\s*/i, "").trim();
  if (!name) return undefined;

  const encoded = encodeURIComponent(name.replace(/\s+/g, "_")).replace(/%2F/g, "/");
  return `https://liquipedia.net/${wiki}/Special:FilePath/${encoded}`;
}

function socialLinks(params: Record<string, string>): TeamSocial[] {
  const entries: TeamSocial[] = [];
  const add = (label: string, value: string | undefined, base?: string) => {
    const raw = displayValue(value);
    if (!raw) return;

    const href = /^https?:\/\//i.test(raw)
      ? raw
      : base
        ? `${base}${raw.replace(/^@/, "")}`
        : `https://${raw}`;

    entries.push({ label, href });
  };

  add("X", params.twitter, "https://x.com/");
  add("Facebook", params.facebook, "https://facebook.com/");
  add("Instagram", params.instagram, "https://instagram.com/");
  add("YouTube", params.youtube, "https://youtube.com/@");
  add("Twitch", params.twitch, "https://twitch.tv/");
  add("Discord", params.discord, "https://discord.gg/");
  add("Website", params.website);

  return entries;
}

function people(templates: Template[], wiki: string): {
  players: ExtractedPlayer[];
  staff: ExtractedStaff[];
} {
  const players: ExtractedPlayer[] = [];
  const staff: ExtractedStaff[] = [];
  const seen = new Set<string>();

  for (const template of templates) {
    const params = templateParams(template.body);
    const handle = displayValue(params.id ?? params.handle ?? params.ign);
    if (!handle) continue;

    const key = handle.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const role = displayValue(params.role);
    // A player's nationality comes from that player's own row. The team's
    // location was the old fallback, which stamped the org's country onto every
    // import whose row simply left the field empty.
    const flag = flagOf(params.flag) ?? countryCode(displayValue(params.country));
    const photo = displayValue(params.image) ?? displayValue(params.photo);
    const joinedAt = displayValue(params.joindate ?? params.joined);
    const status = displayValue(params.status)?.toLowerCase() ?? "";

    if (template.name === "player" || template.name === "squad player" || template.name === "team player") {
      players.push({
        ign: handle,
        realName: displayValue(params.name),
        role,
        flag,
        photoUrl: fileUrl(photo, wiki),
        isStarter: !/bench|inactive|former|retired|left/.test(status),
        joinedAt,
      });
      continue;
    }

    staff.push({
      handle,
      name: displayValue(params.name),
      role: role ?? template.name.replace(/\b\w/g, (letter) => letter.toUpperCase()),
      department: staffDepartment(role, template.name),
      flag,
      photoUrl: fileUrl(photo, wiki),
    });
  }

  return { players, staff };
}

export async function extractLiquipediaTeam(target: TeamTarget): Promise<TeamProfile | undefined> {
  let url: URL;
  try {
    url = new URL(target.url);
  } catch {
    return undefined;
  }

  const segments = url.pathname.split("/").filter(Boolean);
  const wiki = (segments[0] ?? "").toLowerCase();
  const page = decodeURIComponent(segments.slice(1).join("/").replace(/_/g, " "));
  if (!wiki || !page) return undefined;

  const game: TitleId = titleIdForWiki(wiki) ?? target.game;
  const apiUrl =
    `https://liquipedia.net/${wiki}/api.php` +
    `?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json&formatversion=2&redirects=1`;

  const payload = await fetchJsonDocument(apiUrl, 21_600);
  if (typeof payload !== "object" || payload === null) return undefined;

  const parse = (payload as { parse?: unknown }).parse;
  if (typeof parse !== "object" || parse === null) return undefined;

  const record = parse as { title?: unknown; wikitext?: unknown };
  const wikitext = typeof record.wikitext === "string" ? record.wikitext : undefined;
  if (!wikitext) return undefined;

  const infobox = collectTemplates(wikitext, new Set(["infobox team", "infobox team2"]))[0];
  const params: Record<string, string> = infobox ? templateParams(infobox.body) : {};

  const name =
    displayValue(params.name) ??
    displayValue(params.romanized_name) ??
    (typeof record.title === "string" ? record.title : page);
  if (!name) return undefined;

  const country = displayValue(params.location ?? params.country);
  const { players, staff } = people(collectTemplates(wikitext, PEOPLE_TEMPLATES), wiki);

  const logo = displayValue(params.logo ?? params.image);
  const lightLogo = displayValue(params.logolight ?? params.logo_light ?? params.lightlogo);
  const sourcePage = `https://liquipedia.net/${wiki}/${encodeURIComponent(page.replace(/ /g, "_"))}`;

  return {
    slug: target.slug ?? slugify(name),
    name,
    tag: displayValue(params.tag ?? params.abbreviation),
    game,
    region: displayValue(params.region),
    country,
    logoUrl: fileUrl(logo, wiki),
    lightLogoUrl: fileUrl(lightLogo, wiki),
    socials: socialLinks(params),
    players,
    staff,
    source: "liquipedia",
    sourceUrl: sourcePage || target.url,
    attribution: ATTRIBUTION,
    fetchedAt: new Date().toISOString(),
  };
}

/** The page slug a Liquipedia URL names, for a directory entry with no parse. */
export function liquipediaSlug(url: string): string | undefined {
  const segment = lastSegment(url);
  return segment ? slugify(segment.replace(/_/g, " ")) : undefined;
}
