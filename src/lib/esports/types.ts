import type { Match, Tournament } from "@/lib/types";

/**
 * The normalised surface every provider is reduced to.
 *
 * Nothing outside `src/lib/esports` sees a provider's own shape: a PandaScore
 * match, an OpenDota live game and a VLR row all come out as `BoardMatch`, and
 * the app keeps reading the `Match` contract it already knew.
 */
export type ProviderId = "pandascore" | "opendota" | "liquipedia" | "vlr" | "seed";

export interface ProviderHealth {
  id: ProviderId;
  /** Whether the credentials or switch this provider needs are present. */
  configured: boolean;
  ok: boolean;
  /** Human-readable reason for a degraded read. Never contains a secret. */
  note?: string;
  items: number;
  latencyMs: number;
}

export interface BoardMatch extends Match {
  source: ProviderId;
}

export interface LiveBoard {
  /** ISO timestamp of the read that produced this board. */
  generatedAt: string;
  live: BoardMatch[];
  upcoming: BoardMatch[];
  results: BoardMatch[];
  tournaments: Tournament[];
  health: ProviderHealth[];
  /** True when no provider contributed and the board fell back to seed data. */
  degraded: boolean;
}

export interface ProviderResult<T> {
  items: T[];
  health: ProviderHealth;
}

export function emptyHealth(
  id: ProviderId,
  configured: boolean,
  note?: string,
): ProviderHealth {
  return { id, configured, ok: false, note, items: 0, latencyMs: 0 };
}
