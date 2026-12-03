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
// The request itself — identifying User-Agent, per-host spacing, timeout and
// 429 handling — lives in `web-extractors/fetch.ts`, shared with the Liquipedia
// and HLTV extractors so two scrapers cannot pace one host differently.
import { fetchText } from "./web-extractors/fetch";

export interface ScrapedPerson {
  handle: string;
  fullName?: string;
  /** Only present for the staff line, which the source publishes a role for. */
  role?: string;
  /** Two-letter code taken from the flag icon inside the roster entry. */
  country?: string;
  /** Absolute portrait URL when the roster entry carries one. */
  photoUrl?: string;
  vlrUrl: string;
}

export interface ScrapedTeam {
  name: string;
  /** The org's short tag from the page header, without its leading hash. */
  tag?: string;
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
/** Staff entries print their title under the name. */
const ROLE = /team-roster-item-name-role[^>]*>([\s\S]*?)<\/div>/i;
/** The portrait, when the entry has one. */
const PORTRAIT = /<img[^>]+src="([^"]+)"/i;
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

/** VLR serves some assets protocol-relative; a browser reads that as https. */
function assetUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  if (value.startsWith("//")) return `https:${value}`;
  return /^https?:\/\//i.test(value) ? value : undefined;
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
    role: first(block, ROLE),
    country: FLAG.exec(block)?.[1]?.toUpperCase(),
    photoUrl: assetUrl(PORTRAIT.exec(block)?.[1]),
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

async function loadVlrTeam(teamId: number): Promise<ScrapedTeam | undefined> {
  const sourceUrl = `https://www.vlr.gg/team/${teamId}/`;
  const html = await fetchText(sourceUrl, 3_600);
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
    tag: first(html, /team-header-tag[^>]*>([\s\S]*?)<\/div>/i)?.replace(/^#/, ""),
    country: first(html, /class="[^"]*team-header-country[^"]*"[^>]*>([\s\S]*?)<\/div>/i),
    logoUrl: assetUrl(first(html, /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i)),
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
const PARSER_VERSION = 6;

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
