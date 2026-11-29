import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { mapVlrMatch, vlrSegments } from "../normalize";
import { emptyHealth, type BoardMatch, type ProviderResult } from "../types";

/**
 * VLR — VALORANT match list via the community mirror.
 *
 * vlr.gg itself has no public JSON API, so this reads the widely-used mirror
 * that reshapes its match list. Point `VLR_API_URL` at your own mirror in
 * production: the normaliser only needs `team1`, `team2`, `match_event`,
 * `unix_timestamp` and the optional `score1`/`score2` pair.
 */

const WINDOWS = [
  { query: "live", status: "live" },
  { query: "upcoming", status: "upcoming" },
] as const;

export async function fetchVlrMatches(): Promise<ProviderResult<BoardMatch>> {
  const started = Date.now();

  const requests = WINDOWS.map(async ({ query, status }) => {
    const url = `${esportsConfig.vlr.baseUrl}/match?q=${query}`;
    const payload = await fetchJson(url);
    return vlrSegments(payload)
      .map((raw) => mapVlrMatch(raw, status))
      .filter((match): match is BoardMatch => match !== null);
  });

  const settled = await Promise.allSettled(requests);

  const items: BoardMatch[] = [];
  let failures = 0;
  let firstFailure: string | undefined;

  for (const result of settled) {
    if (result.status === "fulfilled") {
      items.push(...result.value);
      continue;
    }
    failures += 1;
    if (!firstFailure) {
      firstFailure =
        result.reason instanceof ProviderError
          ? result.reason.message
          : "request failed";
    }
  }

  return {
    items,
    health: {
      id: "vlr",
      configured: true,
      ok: failures < settled.length,
      note:
        failures === 0
          ? undefined
          : `${failures}/${settled.length} windows failed (${firstFailure})`,
      items: items.length,
      latencyMs: Date.now() - started,
    },
  };
}
