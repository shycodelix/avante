import type { TitleId, Tournament } from "@/lib/types";
import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { asArray, mapPandaScoreTournament } from "../normalize";
import { emptyHealth, type ProviderResult } from "../types";

const TITLE_SLUGS: { slug: string; titleId: TitleId }[] = [
  { slug: "lol", titleId: "league-of-legends" },
  { slug: "valorant", titleId: "valorant" },
  { slug: "csgo", titleId: "cs2" },
  { slug: "dota2", titleId: "dota-2" },
  { slug: "rl", titleId: "rocket-league" },
];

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
    TITLE_SLUGS.map(async ({ slug, titleId }) => {
      const url = `${esportsConfig.pandascore.baseUrl}/${slug}/tournaments/upcoming?per_page=20`;
      const payload = await fetchJson(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return asArray(payload)
        .map((raw) => mapPandaScoreTournament(raw, titleId))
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
        result.reason instanceof ProviderError ? result.reason.message : "request failed";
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
          : `${failures}/${settled.length} tournament feeds failed (${firstFailure})`,
      items: items.length,
      latencyMs: Date.now() - started,
    },
  };
}
