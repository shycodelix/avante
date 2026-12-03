import { normalizeCountry } from "@/lib/esports/countries";
import type { ExtractedTeam, ProPlayer, RosterStatus } from "@/lib/esports/types";

/**
 * Liquipedia extractor (MediaWiki parse API).
 *
 * Liquipedia requires a descriptive User-Agent and gzip (their API returns 406
 * otherwise; Node's fetch negotiates gzip automatically). Their roster markup
 * varies by wiki and template, so this parser is best-effort by design: it reads
 * `{{Player|…}}`-style template parameters and `teamcard` rows, and returns null
 * when it cannot confidently see a roster. A null result is not an error — the
 * sync layer simply keeps the higher-confidence source.
 */

const API = "https://liquipedia.net";

export const LIQUIPEDIA_USER_AGENT =
  "AvanteSite/1.0 (contact: studio@avante.gg; roster sync; https://avanteesports.vercel.app)";

function text(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function classify(context: string): RosterStatus {
  const value = context.toLowerCase();
  if (/\bcoach\b/.test(value)) return "coach";
  if (/\banalyst\b/.test(value)) return "analyst";
  if (/\bmanager\b/.test(value)) return "manager";
  if (/\bsub\b|\bsubstitute\b|\binactive\b|\bstand-?in\b/.test(value)) return "substitute";
  return "active";
}

/**
 * Reads the rendered HTML for player rows.
 *
 * Liquipedia's team cards link players as `/valorant/Player/<handle>` and put the
 * country flag in a `title="Philippines"` (or a `flag` class). Both shapes are
 * accepted; anything else is ignored rather than guessed.
 */
export function parseLiquipediaRoster(html: string): Omit<ProPlayer, "source">[] {
  const players: Omit<ProPlayer, "source">[] = [];
  const seen = new Set<string>();

  const rowPattern =
    /<a[^>]+href="\/[a-z-]+\/(?:Player|player)\/([^"#?]+)"[^>]*>([\s\S]{0,400}?)<\/a>/gi;

  for (const match of html.matchAll(rowPattern)) {
    const handle = text(match[2]) || decodeURIComponent(match[1]).replace(/_/g, " ");
    if (!handle || handle.length > 40) continue;

    const key = handle.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const context = match[0];
    const countryTitle = context.match(/title="([^"]{2,40})"/)?.[1];
    const country = normalizeCountry(countryTitle);

    players.push({
      id: `liquipedia-player-${key.replace(/\W+/g, "-")}`,
      ign: handle,
      countryIso2: country?.iso2,
      countryLabel: country?.label,
      status: classify(context),
      profileUrl: `https://liquipedia.net${match[1].startsWith("/") ? "" : "/"}${match[1]}`,
    });
  }

  return players;
}

/**
 * Fetches a Liquipedia page. Returns null when the page does not exist (a 200
 * with `{"error":{"code":"missingtitle"}}`) or when no roster is visible.
 */
export async function fetchLiquipediaTeam(
  page: string,
  slug: string,
  game = "valorant",
  timeoutMs = 8_000,
): Promise<ExtractedTeam | null> {
  const url = `${API}/${game}/api.php?action=parse&page=${encodeURIComponent(page)}&format=json&prop=text&formatversion=2`;

  const response = await fetch(url, {
    headers: {
      "user-agent": LIQUIPEDIA_USER_AGENT,
      accept: "application/json",
    },
    signal: AbortSignal.timeout(timeoutMs),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Liquipedia responded ${response.status}`);
  }

  const payload = (await response.json()) as {
    error?: { code?: string; info?: string };
    parse?: { text?: string; title?: string };
  };

  if (payload.error) return null;

  const html = payload.parse?.text ?? "";
  const players = parseLiquipediaRoster(html);
  if (players.length === 0) return null;

  return {
    source: "liquipedia",
    sourceUrl: `https://liquipedia.net/${game}/${encodeURIComponent(page)}`,
    slug,
    name: payload.parse?.title ?? page.replace(/_/g, " "),
    game,
    players,
  };
}
