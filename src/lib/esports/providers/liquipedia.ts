import type { TitleId, Tournament } from "@/lib/types";
import { esportsConfig } from "../config";
import { ProviderError, fetchJson, liquipediaGate } from "../http";
import { asArray, asRecord, mapLiquipediaTournament } from "../normalize";
import { emptyHealth, type ProviderResult } from "../types";

/**
 * Liquipedia (LPDB v3) — tournament coverage and circuit context.
 *
 * Two APIs exist and only one is structured. The MediaWiki API (see
 * `scripts/liquipedia-probe.mjs`) returns wikitext, which is fine for resolving
 * a circuit to its page and linking back, not for a scoreboard. LPDB v3 returns
 * typed tournament records and needs a key, which Liquipedia issues free for
 * non-commercial use.
 *
 * Terms honoured here: descriptive User-Agent, gzip, and at most one request
 * every two seconds through `liquipediaGate()`. Content is CC-BY-SA, so any
 * page rendering it must attribute Liquipedia — the tournament view does.
 */

const WIKIS: { wiki: string; titleId: TitleId }[] = [
  { wiki: "leagueoflegends", titleId: "league-of-legends" },
  { wiki: "mobilelegends", titleId: "mobile-legends" },
];

export async function fetchLiquipediaTournaments(): Promise<ProviderResult<Tournament>> {
  const started = Date.now();
  const key = esportsConfig.liquipedia.key;

  if (!key) {
    return {
      items: [],
      health: emptyHealth("liquipedia", false, "LIQUIPEDIA_API_KEY is not set"),
    };
  }

  const items: Tournament[] = [];
  const failureNotes: string[] = [];

  // Serialised on purpose: the gate enforces the two-second spacing, so issuing
  // these in parallel would only queue them and slow the first response.
  for (const { wiki, titleId } of WIKIS) {
    await liquipediaGate();
    try {
      const url = `${esportsConfig.liquipedia.baseUrl}/tournament?wiki=${encodeURIComponent(
        wiki,
      )}&limit=10&order=startdate%20DESC`;
      const payload = await fetchJson(url, {
        headers: { Authorization: `Apikey ${key}` },
      });

      // LPDB answers with `{ result: [...] }`; older mirrors send a bare array.
      const envelope = asRecord(payload);
      const result = Array.isArray(payload)
        ? payload
        : asArray(envelope?.result);

      for (const raw of result) {
        const mapped = mapLiquipediaTournament(raw, titleId);
        if (mapped) items.push(mapped);
      }
    } catch (error) {
      failureNotes.push(
        `${wiki}: ${error instanceof ProviderError ? error.message : "request failed"}`,
      );
    }
  }

  return {
    items,
    health: {
      id: "liquipedia",
      configured: true,
      ok: failureNotes.length < WIKIS.length,
      note: failureNotes.length > 0 ? failureNotes.join(" · ") : undefined,
      items: items.length,
      latencyMs: Date.now() - started,
    },
  };
}
