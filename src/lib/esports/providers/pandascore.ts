import { esportsConfig } from "../config";
import { PANDASCORE_GAME_FILTER } from "../games";
import { ProviderError, fetchJson } from "../http";
import { asArray, mapPandaScoreMatch } from "../normalize";
import { emptyHealth, type BoardMatch, type ProviderResult } from "../types";

/** Free fixtures only: three global calls cover every supported PandaScore game. */
const WINDOWS = ["running", "upcoming", "past"] as const;

export async function fetchPandaScoreMatches(): Promise<ProviderResult<BoardMatch>> {
  const started = Date.now();
  const token = esportsConfig.pandascore.token;

  if (!token) {
    return {
      items: [],
      health: emptyHealth("pandascore", false, "PANDASCORE_TOKEN is not set"),
    };
  }

  const settled = await Promise.allSettled(
    WINDOWS.map(async (window) => {
      const url = new URL(`${esportsConfig.pandascore.baseUrl}/matches/${window}`);
      url.searchParams.set("filter[videogame]", PANDASCORE_GAME_FILTER);
      url.searchParams.set("per_page", "100");
      const payload = await fetchJson(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return asArray(payload)
        .map((raw) => mapPandaScoreMatch(raw))
        .filter((match): match is BoardMatch => match !== null);
    }),
  );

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
      id: "pandascore",
      configured: true,
      ok: failures < settled.length,
      note:
        failures === 0
          ? undefined
          : `${failures}/${settled.length} match windows failed (${firstFailure})`,
      items: items.length,
      latencyMs: Date.now() - started,
    },
  };
}
