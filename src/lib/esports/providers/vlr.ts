import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { mapVlrMatch, vlrSegments } from "../normalize";
import { emptyHealth, type BoardMatch, type ProviderResult } from "../types";

/**
 * VLR — optional VALORANT match list via an explicitly configured mirror.
 *
 * The shared mirror has returned HTTP 402, so it is not called by default. Set
 * `VLR_API_URL` only to a mirror you are authorized to use.
 */

const WINDOWS = [
  { query: "live", status: "live" },
  { query: "upcoming", status: "upcoming" },
] as const;

export async function fetchVlrMatches(): Promise<ProviderResult<BoardMatch>> {
  const started = Date.now();
  const baseUrl = esportsConfig.vlr.baseUrl;
  if (!baseUrl) {
    return {
      items: [],
      health: emptyHealth("vlr", false, "VLR_API_URL is not set; the shared mirror is unavailable"),
    };
  }

  const requests = WINDOWS.map(async ({ query, status }) => {
    const url = `${baseUrl}/match?q=${query}`;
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
