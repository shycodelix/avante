import type { TitleId } from "@/lib/types";
import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { asArray, mapPandaScoreMatch } from "../normalize";
import { emptyHealth, type BoardMatch, type ProviderResult } from "../types";

/**
 * PandaScore — the free fixtures plan.
 *
 * 1,000 requests/hour, no per-game charge for schedules, results and context.
 * That covers exactly what this site renders; per-map stats and true real-time
 * scores are paid tiers and are deliberately not depended on.
 *
 * One API slug per title, two windows each (running, upcoming), ten calls in
 * parallel on a cold cache and then nothing for five minutes. At that rate the
 * hourly quota is never the binding constraint.
 */

const TITLE_SLUGS: { slug: string; titleId: TitleId }[] = [
  { slug: "lol", titleId: "league-of-legends" },
  { slug: "valorant", titleId: "valorant" },
  { slug: "csgo", titleId: "cs2" },
  { slug: "dota2", titleId: "dota-2" },
  { slug: "rl", titleId: "rocket-league" },
];

const WINDOWS = ["running", "upcoming"] as const;

export async function fetchPandaScoreMatches(): Promise<ProviderResult<BoardMatch>> {
  const started = Date.now();
  const token = esportsConfig.pandascore.token;

  if (!token) {
    return {
      items: [],
      health: emptyHealth("pandascore", false, "PANDASCORE_TOKEN is not set"),
    };
  }

  const requests = TITLE_SLUGS.flatMap(({ slug, titleId }) =>
    WINDOWS.map(async (window) => {
      const url = `${esportsConfig.pandascore.baseUrl}/${slug}/matches/${window}?per_page=20`;
      const payload = await fetchJson(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return asArray(payload)
        .map((raw) => mapPandaScoreMatch(raw, titleId))
        .filter((match): match is BoardMatch => match !== null);
    }),
  );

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
      id: "pandascore",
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
