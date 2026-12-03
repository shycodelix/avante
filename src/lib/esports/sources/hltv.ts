import type { ExtractedTeam } from "@/lib/esports/types";

/**
 * HLTV extractor.
 *
 * HLTV sits behind Cloudflare, which answers a plain server-side request with a
 * 403 "Just a moment…" challenge. There is no supported way to bypass that, and
 * this project will not try to: the extractor reports the block as a failure and
 * the sync layer carries on with the sources that do respond.
 *
 * Kept as a real module (rather than a comment) because the merge priority and
 * the health readout both need to know HLTV was attempted.
 */

export const HLTV_USER_AGENT =
  "AvanteSite/1.0 (+https://avanteesports.vercel.app; roster sync)";

export interface HltvResult {
  team: ExtractedTeam | null;
  /** Populated when the source answered with something other than a team page. */
  failure?: string;
}

export async function fetchHltvTeam(
  hltvId: string,
  slug: string,
  timeoutMs = 8_000,
): Promise<HltvResult> {
  const url = `https://www.hltv.org/team/${hltvId}/${slug}`;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { "user-agent": HLTV_USER_AGENT, accept: "text/html" },
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
  } catch (error) {
    return { team: null, failure: error instanceof Error ? error.message : "network error" };
  }

  if (response.status === 403 || response.status === 503) {
    return { team: null, failure: `blocked by Cloudflare (${response.status})` };
  }
  if (!response.ok) {
    return { team: null, failure: `HLTV responded ${response.status}` };
  }

  const html = await response.text();
  if (/Just a moment|cf-challenge/i.test(html)) {
    return { team: null, failure: "blocked by Cloudflare challenge" };
  }

  // Reached only if the block ever lifts; the roster table is the same shape the
  // other sources use, so the shared classifier applies.
  const players = [...html.matchAll(/<div class="bodyshot-team[^"]*">([\s\S]*?)<\/div>\s*<\/div>/g)]
    .flatMap((match) =>
      [...match[1].matchAll(/<a[^>]+href="\/player\/(\d+)\/([^"]+)"[^>]*title="([^"]*)"/g)].map(
        (player) => ({
          id: `hltv-player-${player[1]}`,
          ign: player[3] || player[2],
          status: "active" as const,
          profileUrl: `https://www.hltv.org/player/${player[1]}/${player[2]}`,
        }),
      ),
    )
    .filter((player, index, all) => all.findIndex((entry) => entry.id === player.id) === index);

  if (players.length === 0) {
    return { team: null, failure: "no roster table in the response" };
  }

  return {
    team: {
      source: "hltv",
      sourceUrl: url,
      slug,
      name: slug.replace(/-/g, " "),
      game: "cs2",
      players,
    },
  };
}
