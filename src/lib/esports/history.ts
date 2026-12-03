import { readSnapshot, writeSnapshot } from "@/lib/http";

/**
 * Recent refresh runs.
 *
 * A single "last synced" timestamp cannot tell you whether a provider has been
 * failing for twenty minutes or whether a sync simply has not been due yet. The
 * last {@link MAX_HISTORY} runs are kept on the same disk tier as the snapshots
 * and published by the health endpoint.
 */

export interface RefreshRun {
  at: string;
  ok: boolean;
  source: string;
  durationMs: number;
  degraded: boolean;
  counts: { fixtures: number; live: number; stats: number; circuits: number };
  providers: { id: string; ok: boolean; skipped: boolean; latencyMs: number; items: number }[];
  error?: string;
}

export const HISTORY_KEY = "esports-refresh-history";
export const MAX_HISTORY = 20;

function isRun(value: unknown): value is RefreshRun {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as RefreshRun).at === "string" &&
    typeof (value as RefreshRun).ok === "boolean"
  );
}

export async function getRefreshHistory(): Promise<RefreshRun[]> {
  const cached = await readSnapshot<RefreshRun[]>(HISTORY_KEY, Array.isArray);
  return Array.isArray(cached?.data) ? cached.data.filter(isRun) : [];
}

export async function recordRefresh(run: RefreshRun): Promise<RefreshRun[]> {
  const history = [run, ...(await getRefreshHistory())].slice(0, MAX_HISTORY);
  await writeSnapshot(HISTORY_KEY, history, "refresh-history");
  return history;
}
