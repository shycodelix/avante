import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { asArray, mapOpenDotaMatch } from "../normalize";
import { emptyHealth, type BoardMatch, type ProviderResult } from "../types";

/**
 * OpenDota — free, keyless, and the most complete Dota 2 source there is.
 *
 * `/proMatches` returns the last hundred professional games with both team
 * names, scores and league context. `/live` exists but carries no team names,
 * so it cannot drive a scoreboard on its own; rather than invent a pairing from
 * picks and bans, this adapter contributes results only and adds live rows when
 * the names are present.
 */

const RECENCY_MS = 72 * 60 * 60 * 1000;

export async function fetchOpenDotaMatches(): Promise<ProviderResult<BoardMatch>> {
  const started = Date.now();

  try {
    const payload = await fetchJson(`${esportsConfig.openDota.baseUrl}/proMatches`, {
      accept: "application/json",
    });

    const cutoff = Date.now() - RECENCY_MS;
    const items = asArray(payload)
      .map((raw) => mapOpenDotaMatch(raw))
      .filter((match): match is BoardMatch => match !== null)
      .filter((match) => Date.parse(match.startsAt) >= cutoff);

    return {
      items,
      health: {
        id: "opendota",
        configured: true,
        ok: true,
        items: items.length,
        latencyMs: Date.now() - started,
      },
    };
  } catch (error) {
    return {
      items: [],
      health: emptyHealth(
        "opendota",
        true,
        error instanceof ProviderError ? error.message : "request failed",
      ),
    };
  }
}
