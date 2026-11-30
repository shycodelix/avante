import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { asArray, mapPandaScoreMatch } from "../normalize";
import { emptyHealth, type BoardMatch, type ProviderResult } from "../types";
import { getPandaScoreGames } from "./pandascore-games";

/** Free fixtures only: three global calls cover every supported PandaScore game. */
const WINDOWS = ["running", "upcoming", "past"] as const;

/**
 * One status window.
 *
 * The videogame filter keeps the 100-row page relevant, but a provider that
 * rejects the parameter must not cost the whole window: a 400 is retried
 * without it, and `mapPandaScoreMatch` drops anything the site does not cover.
 */
async function readWindow(window: string, token: string, ids: number[]): Promise<unknown[]> {
  const base = `${esportsConfig.pandascore.baseUrl}/matches/${window}`;

  const urlFor = (filtered: boolean): string => {
    const url = new URL(base);
    if (filtered && ids.length > 0) {
      url.searchParams.set("filter[videogame]", ids.join(","));
    }
    url.searchParams.set("per_page", "100");
    return url.toString();
  };

  const headers = { Authorization: `Bearer ${token}` };

  try {
    return asArray(await fetchJson(urlFor(true), { headers }));
  } catch (error) {
    // A rejected filter parameter (400/404/422) must not cost the window; auth
    // and rate-limit failures are real and propagate.
    const rejected =
      error instanceof ProviderError &&
      (error.status === 400 || error.status === 404 || error.status === 422);
    if (rejected) {
      return asArray(await fetchJson(urlFor(false), { headers }));
    }
    throw error;
  }
}

export async function fetchPandaScoreMatches(): Promise<ProviderResult<BoardMatch>> {
  const started = Date.now();
  const token = esportsConfig.pandascore.token;

  if (!token) {
    return {
      items: [],
      health: emptyHealth("pandascore", false, "PANDASCORE_TOKEN is not set"),
    };
  }

  const games = await getPandaScoreGames();
  const settled = await Promise.allSettled(
    WINDOWS.map(async (window) =>
      (await readWindow(window, token, games.ids))
        .map((raw) => mapPandaScoreMatch(raw))
        .filter((match): match is BoardMatch => match !== null),
    ),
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

  const notes: string[] = [];
  if (failures > 0) {
    notes.push(`${failures}/${settled.length} match windows failed (${firstFailure})`);
  }
  if (!games.resolved && games.note) notes.push(games.note);

  return {
    items,
    health: {
      id: "pandascore",
      configured: true,
      ok: failures < settled.length,
      note: notes.length > 0 ? notes.join(" · ") : undefined,
      items: items.length,
      latencyMs: Date.now() - started,
    },
  };
}
