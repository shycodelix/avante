import { normalizeCountry } from "@/lib/esports/countries";
import type { ExtractedTeam, ProPlayer, RosterStatus } from "@/lib/esports/types";

/**
 * VLR.gg team extractor.
 *
 * VLR is server-rendered and stable enough to parse with conservative string
 * slicing rather than a DOM parser (no dependency, no `jsdom` in the bundle).
 * The parser only claims what it can see: a player row must have an alias and a
 * player link, everything else is optional.
 */

const BASE = "https://www.vlr.gg";

export const VLR_USER_AGENT =
  "AvanteSite/1.0 (+https://avanteesports.vercel.app; roster sync)";

function decode(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function text(html: string): string {
  return decode(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function absolute(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("//")) return `https:${url}`;
  if (url.startsWith("/")) return `${BASE}${url}`;
  return url;
}

/** Classifies a roster row from the text the source itself printed. */
export function classifyStatus(context: string): RosterStatus {
  const value = context.toLowerCase();
  if (/\bhead coach\b|\bcoach\b/.test(value)) return "coach";
  if (/\banalyst\b/.test(value)) return "analyst";
  if (/\bmanager\b|\bgm\b|general manager/.test(value)) return "manager";
  if (/\bsub\b|\bsubstitute\b|\bstand-?in\b|\binactive\b|\bbench\b|\b6th\b/.test(value)) {
    return "substitute";
  }
  return "active";
}

function readAttr(html: string, attribute: string): string | undefined {
  const match = html.match(new RegExp(`${attribute}="([^"]+)"`));
  return match ? decode(match[1]) : undefined;
}

/** Parses one `<div class="team-roster-item">` chunk. */
export function parseRosterItem(chunk: string): Omit<ProPlayer, "source"> | null {
  const aliasMatch = chunk.match(/team-roster-item-name-alias"[^>]*>([\s\S]*?)<\/div>/);
  if (!aliasMatch) return null;

  // The alias cell also holds the flag element; strip it before reading the IGN.
  const ign = text(aliasMatch[1]);
  if (!ign) return null;

  const realMatch = chunk.match(/team-roster-item-name-real"[^>]*>([\s\S]*?)<\/div>/);
  const roleMatch = chunk.match(/team-roster-item-name-role"[^>]*>([\s\S]*?)<\/div>/);

  const href = readAttr(chunk, "href");
  const playerId = href?.match(/\/player\/(\d+)\//)?.[1];
  const flag = chunk.match(/flag\s+mod-([a-z]{2})/i)?.[1];

  const context = `${roleMatch ? text(roleMatch[1]) : ""} ${ign}`;

  return {
    id: playerId ? `vlr-player-${playerId}` : `vlr-player-${ign.toLowerCase().replace(/\W+/g, "-")}`,
    ign,
    realName: realMatch ? text(realMatch[1]) || undefined : undefined,
    countryIso2: normalizeCountry(flag)?.iso2,
    countryLabel: normalizeCountry(flag)?.label,
    role: roleMatch ? text(roleMatch[1]) || undefined : undefined,
    status: classifyStatus(context),
    portraitUrl: absolute(readAttr(chunk.match(/<img[^>]+>/)?.[0] ?? "", "src")),
    profileUrl: href ? absolute(href) : undefined,
  };
}

/**
 * Parses VLR's separate staff module.
 *
 * Some profiles list coaching and management in `team-staff-item` cards instead
 * of the roster grid. They are staff by definition, so a row that does not name a
 * specific role is classified as a coach rather than as an active player.
 */
export function parseVlrStaffItems(html: string): Omit<ProPlayer, "source">[] {
  const marker = 'class="team-staff-item"';
  const parts = html.split(marker).slice(1);

  const rows: (Omit<ProPlayer, "source"> | null)[] = parts.map((chunk) => {
      const alias = chunk.match(/team-staff-item-name-alias"[^>]*>([\s\S]*?)<\/div>/);
      if (!alias) return null;

      const ign = text(alias[1]);
      if (!ign) return null;

      const real = chunk.match(/team-staff-item-name-real"[^>]*>([\s\S]*?)<\/div>/);
      const role = chunk.match(/team-staff-item-name-role"[^>]*>([\s\S]*?)<\/div>/);
      const href = readAttr(chunk, "href");
      const playerId = href?.match(/\/player\/(\d+)\//)?.[1];
      const flag = chunk.match(/flag\s+mod-([a-z]{2})/i)?.[1];
      const roleText = role ? text(role[1]) : "";
      const classified = classifyStatus(`${roleText} ${ign}`);

      return {
        id: playerId
          ? `vlr-player-${playerId}`
          : `vlr-staff-${ign.toLowerCase().replace(/\W+/g, "-")}`,
        ign,
        realName: real ? text(real[1]) || undefined : undefined,
        countryIso2: normalizeCountry(flag)?.iso2,
        countryLabel: normalizeCountry(flag)?.label,
        role: roleText || undefined,
        // The module itself says "staff"; the default is the least surprising
        // staff role rather than promoting an unlabelled person to the starting five.
        status:
          classified === "active" || classified === "substitute"
            ? "coach"
            : classified,
        portraitUrl: absolute(chunk.match(/<img[^>]+>/)?.[0] ? readAttr(chunk.match(/<img[^>]+>/)?.[0] ?? "", "src") : undefined),
        profileUrl: href ? absolute(href) : undefined,
      };
  });

  return rows.filter((player): player is Omit<ProPlayer, "source"> => player !== null);
}

/** Splits the page into roster rows without depending on nesting depth. */
export function splitRosterItems(html: string): string[] {
  const marker = 'class="team-roster-item"';
  const parts = html.split(marker);
  return parts.slice(1).map((part) => {
    const end = part.indexOf('class="team-roster-item"');
    return end === -1 ? part : part.slice(0, end);
  });
}

export function parseVlrTeam(html: string, slug: string): ExtractedTeam {
  const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "";
  const name =
    text(html.match(/team-header-name"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? "") ||
    text(title.split(":")[0]) ||
    slug;

  const logo = html.match(/team-header-logo"[^>]*>[\s\S]*?<img[^>]+src="([^"]+)"/)?.[1];
  const country = html.match(/team-header-country"[^>]*>[\s\S]*?flag\s+mod-([a-z]{2})/i)?.[1];

  const players = [
    ...splitRosterItems(html)
      .map(parseRosterItem)
      .filter((player): player is Omit<ProPlayer, "source"> => player !== null),
    ...parseVlrStaffItems(html),
  ];

  // De-duplicate: VLR repeats a player when they appear in two modules.
  const seen = new Set<string>();
  const unique = players.filter((player) => {
    const key = player.ign.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    source: "vlr",
    sourceUrl: `${BASE}/team/${slug}`,
    slug,
    name,
    game: "valorant",
    countryIso2: normalizeCountry(country)?.iso2,
    logoUrl: absolute(logo),
    players: unique,
  };
}

/**
 * Fetches and parses a VLR team page.
 *
 * Throws on network/HTTP failure so the caller can fall back to a snapshot; an
 * empty roster is a *successful* extraction of "no players listed".
 */
export async function fetchVlrTeam(
  vlrId: string,
  slug: string,
  timeoutMs = 8_000,
): Promise<ExtractedTeam> {
  const url = `${BASE}/team/${vlrId}/${slug}`;
  const response = await fetch(url, {
    headers: {
      "user-agent": VLR_USER_AGENT,
      accept: "text/html,application/xhtml+xml",
    },
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`VLR responded ${response.status}`);
  }

  const html = await response.text();
  if (html.length < 1_000) {
    throw new Error("VLR returned an unexpectedly small page");
  }

  return parseVlrTeam(html, slug);
}
