import type { TitleId } from "@/lib/types";

import { cached } from "../cache";
import { esportsConfig } from "../config";
import { ProviderError, fetchJson } from "../http";
import { asArray, asNumber, asRecord } from "../normalize";
import { PANDASCORE_GAMES, pandaScoreTitleId } from "../games";

/**
 * The videogames this site covers, as PandaScore itself defines them.
 *
 * Hard-coding provider ids is a bug waiting for a rename: `/videogames` is open
 * to every plan, so the live list is read once a day and the built-in map is
 * only the fallback. This is what keeps a title from silently disappearing when
 * the provider edits a slug.
 */

export interface PandaScoreGameIndex {
  /** Videogame ids to send as the filter, resolved where possible. */
  ids: number[];
  /** Id → title, including ids the built-in map does not know. */
  titles: Map<number, TitleId>;
  /** True when the ids came from the provider rather than the built-in map. */
  resolved: boolean;
  note?: string;
}

const TTL_MS = 24 * 60 * 60 * 1000;

function staticIndex(): PandaScoreGameIndex {
  return {
    ids: PANDASCORE_GAMES.map((game) => game.id),
    titles: new Map(PANDASCORE_GAMES.map((game) => [game.id, game.titleId])),
    resolved: false,
  };
}

async function loadGames(): Promise<PandaScoreGameIndex> {
  const token = esportsConfig.pandascore.token;
  if (!token) return { ...staticIndex(), note: "PANDASCORE_TOKEN is not set" };

  try {
    const payload = await fetchJson(
      `${esportsConfig.pandascore.baseUrl}/videogames?per_page=100`,
      { headers: { Authorization: `Bearer ${token}` } },
    );

    const titles = new Map<number, TitleId>();
    for (const raw of asArray(payload)) {
      const row = asRecord(raw);
      const id = asNumber(row?.id);
      if (id === undefined) continue;
      const titleId = pandaScoreTitleId(row);
      if (titleId) titles.set(id, titleId);
    }

    if (titles.size === 0) {
      return { ...staticIndex(), note: "PandaScore listed no videogame this site covers" };
    }

    return { ids: Array.from(titles.keys()), titles, resolved: true };
  } catch (error) {
    const reason = error instanceof ProviderError ? error.message : "request failed";
    return {
      ...staticIndex(),
      note: `videogame list unavailable (${reason}); using the built-in map`,
    };
  }
}

export async function getPandaScoreGames(): Promise<PandaScoreGameIndex> {
  return cached("provider:pandascore:games", TTL_MS, loadGames);
}
