import type { Tournament } from "@/lib/types";
import { esportsConfig } from "../config";
import { PANDASCORE_GAME_FILTER } from "../games";
import { ProviderError, fetchJson } from "../http";
import { asArray, mapPandaScoreTournament } from "../normalize";
import { emptyHealth, type ProviderResult } from "../types";

const WINDOWS = ["running", "upcoming", "past"] as const;

export async function fetchPandaScoreTournaments(): Promise<ProviderResult<Tournament>> {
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
      const url = new URL(`${esportsConfig.pandascore.baseUrl}/tournaments/${window}`);
      url.searchParams.set("filter[videogame]", PANDASCORE_GAME_FILTER);
      url.searchParams.set("per_page", "100");
      const payload = await fetchJson(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      return asArray(payload)
        .map((raw) => mapPandaScoreTournament(raw))
        .filter((tournament): tournament is Tournament => tournament !== null);
    }),
  );

  const items: Tournament[] = [];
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
          : `${failures}/${settled.length} tournament windows failed (${firstFailure})`,
      items: items.length,
      latencyMs: Date.now() - started,
    },
  };
}
