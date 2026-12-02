/**
 * Direct web extraction for public team pages.
 *
 * Some teams only exist on a public page (a VLR profile, say), with no key and no
 * API behind it, so the page itself is the source. The HTML is fetched with a
 * descriptive User-Agent and a timeout, then read with a few narrow patterns. A
 * page that changes its markup yields nothing rather than a half-parsed team, and
 * the caller keeps whatever it had before.
 */

import { VALORANT_STAFF } from "@/data/valorant";

import { cached } from "./cache";

const TIMEOUT_MS = 6_000;
/**
 * One request at a time to a host, politely spaced: the page is a public site
 * with no published quota, and a burst from the pipeline is what gets a scraper
 * blocked. One deployment serves one team page at a time, so a module-level gate
 * is the whole coordination needed.
 */
const HOST_SPACING_MS = 1_500;
const nextCallAt = new Map<string, number>();

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "unknown";
  }
}

async function pace(url: string): Promise<void> {
  const host = hostOf(url);
  const wait = (nextCallAt.get(host) ?? 0) - Date.now();
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  nextCallAt.set(host, Date.now() + HOST_SPACING_MS);
}
const USER_AGENT =
  "AvanteEsportsSite/1.0 (+https://avanteesports.vercel.app; avanteesports@gmail.com)";

export interface ScrapedPerson {
  handle: string;
  fullName?: string;
  /** Only present for the staff line, which the source publishes a role for. */
  role?: string;
  /** Two-letter code taken from the flag icon inside the roster entry. */
  country?: string;
  vlrUrl: string;
}

export interface ScrapedTeam {
  name: string;
  country?: string;
  logoUrl?: string;
  socials: { label: string; href: string }[];
  players: ScrapedPerson[];
  staff: ScrapedPerson[];
  sourceUrl: string;
}

/** Each roster entry is a `div.team-roster-item` holding one player anchor. */
const ITEM = '<div class="team-roster-item">';
const PLAYER_HREF = /href="([^"]*\/player\/\d+\/[a-z0-9_-]+[^"]*)"/i;
/** The handle sits in the alias div, after the flag icon, in its own div. */
const ALIAS = /team-roster-item-name-alias[^>]*>([\s\S]*?)<\/div>/i;
const REAL = /team-roster-item-name-real[^>]*>([\s\S]*?)<\/div>/i;
/** The country's own flag carries its two-letter code: `class="flag mod-ph"`. */
const FLAG = /class="flag mod-([a-zA-Z]{2})"/i;

const SOCIAL =
  /href="(https?:\/\/(?:www\.)?(facebook|instagram|tiktok|youtube|twitter)\.[^"]+)"/gi;

/** The platform's own spelling, not a capitalised slug. */
const SOCIAL_LABEL: Record<string, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  twitter: "X",
};

function clean(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function first(html: string, pattern: RegExp): string | undefined {
  const match = pattern.exec(html);
  if (!match) return undefined;
  return clean(match[1] ?? "") || undefined;
}

/**
 * Read one `div.team-roster-item`.
 *
 * The alias and the real name are separate divs — a player with no published
 * real name has no second div at all — and the anchor's href is relative to the
 * site while the browser resolves it absolute, so both forms are accepted.
 */
function person(block: string): ScrapedPerson | undefined {
  const href = PLAYER_HREF.exec(block)?.[1];
  if (!href) return undefined;

  const handle = clean(ALIAS.exec(block)?.[1] ?? "").split(" ")[0];
  if (!handle) return undefined;

  return {
    handle,
    fullName: clean(REAL.exec(block)?.[1] ?? "") || undefined,
    country: FLAG.exec(block)?.[1]?.toUpperCase(),
    vlrUrl: new URL(href, "https://www.vlr.gg").toString(),
  };
}


/**
 * The roster block is the only people list on the page; VLR shows a staff group
 * only for teams that have one registered, so staff is empty when it is absent.
 */
function people(html: string): { players: ScrapedPerson[]; staff: ScrapedPerson[] } {
  // Anchor on the heading, not on the item class: the first item's own class
  // attribute is the first match, and starting there split off that player.
  const rosterAt = html.search(/current roster/i);
  const staffAt = html.search(/coaching staff|>staff<|current staff/i);
  const from = rosterAt > 0 ? rosterAt : 0;

  const read = (source: string) =>
    source
      .split(ITEM)
      .slice(1)
      .map((block) => person(block))
      .filter((entry): entry is ScrapedPerson => entry !== undefined);

  if (staffAt > from) {
    return {
      players: read(html.slice(from, staffAt)),
      staff: read(html.slice(staffAt)),
    };
  }

  return { players: read(html.slice(from)), staff: [] };
}

async function fetchHtml(url: string): Promise<string | undefined> {
  await pace(url);

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      next: { revalidate: 3_600, tags: ["scraper:teams"] },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    // A "too many requests" answer says how long to wait: honour it instead of
    // retrying into the same wall.
    if (response.status === 429) {
      const after = Number(response.headers.get("retry-after"));
      if (Number.isFinite(after) && after > 0) {
        nextCallAt.set(hostOf(url), Date.now() + after * 1_000);
      }
      return undefined;
    }

    if (!response.ok) return undefined;
    return await response.text();
  } catch {
    return undefined;
  }
}

async function loadVlrTeam(teamId: number): Promise<ScrapedTeam | undefined> {
  const sourceUrl = `https://www.vlr.gg/team/${teamId}/`;
  const html = await fetchHtml(sourceUrl);
  if (!html) return undefined;

  const name =
    first(html, /<h1[^>]*class="[^"]*wf-title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i) ??
    first(html, /<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i)?.replace(
      /\s*[|:].*$/,
      "",
    );
  if (!name) return undefined;

  // Socials are taken from the team header only. The page footer carries the
  // host's own accounts — one of those was landing in this team's links — and
  // the header's anchors carry the bare URL as their text, so the label comes
  // from the URL itself rather than from the text node.
  const linksAt = html.indexOf("team-header-links");
  const header = linksAt >= 0 ? html.slice(linksAt, linksAt + 4_000) : "";

  const socials = Array.from(header.matchAll(SOCIAL)).map((match) => ({
    label: SOCIAL_LABEL[match[2] ?? ""] ?? "Link",
    href: match[1] ?? "",
  }));

  const { players, staff } = people(html);

  // VLR publishes a staff group only for teams that have one registered, and our
  // own division's staff are already recorded from the official folder. For that
  // team the curated line fills the gap; another team's page stays as its source.
  const curated =
    teamId === 25782
      ? VALORANT_STAFF.map((member) => ({
          handle: member.handle,
          fullName: member.fullName,
          role: member.role,
          vlrUrl: member.vlrUrl ?? sourceUrl,
        }))
      : [];

  return {
    name,
    country: first(html, /class="[^"]*team-header-country[^"]*"[^>]*>([\s\S]*?)<\/div>/i),
    logoUrl: first(html, /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i),
    socials: socials.filter((entry) => entry.href),
    players,
    staff: staff.length > 0 ? staff : curated,
    sourceUrl,
  };
}

/**
 * Version of the parser below.
 *
 * The snapshot is shared by every instance, so a parse written by an older parser
 * outlives the deploy that fixed it — an empty roster stayed empty for the whole
 * hour. Bump this whenever the patterns change.
 */
const PARSER_VERSION = 5;

export interface ScraperHealth {
  ok: boolean;
  at: string;
  rows: number;
  note?: string;
}

/** The last team page read, so `/status` can say why it produced no rows. */
let lastRun: ScraperHealth | undefined;
const teamRuns = new Map<number, ScraperHealth>();

export function scraperHealth(teamId?: number): ScraperHealth | undefined {
  return teamId === undefined ? lastRun : teamRuns.get(teamId);
}

/** One team page, cached for an hour; the caller falls back to what it has. */
export async function scrapeVlrTeam(teamId: number): Promise<ScrapedTeam | undefined> {
  const team = await cached(
    `scraper:vlr:v${PARSER_VERSION}:${teamId}`,
    3_600_000,
    () => loadVlrTeam(teamId),
  );

  const rows = team ? team.players.length + team.staff.length : 0;
  const health: ScraperHealth = {
    ok: Boolean(team) && rows > 0,
    at: new Date().toISOString(),
    rows,
    note: team
      ? rows === 0
        ? "page read, but no roster rows parsed — the markup may have changed"
        : undefined
      : "the source page was unavailable or blocked",
  };
  lastRun = health;
  teamRuns.set(teamId, health);

  return team;
}
