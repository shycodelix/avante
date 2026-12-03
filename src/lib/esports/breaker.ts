/**
 * Per-provider circuit breaker.
 *
 * A provider that has failed three times in a row is skipped for a cooling-off
 * window instead of being called again on every request. The state is
 * process-local on purpose: it is a load-shedding device, not a source of truth,
 * and a new instance starting with a closed breaker is the behaviour we want.
 *
 * Every result is recorded, so `/api/esports/health` can report *why* a provider
 * was skipped rather than showing an unexplained empty dataset.
 */

export type BreakerStatus = "closed" | "open" | "half-open";

export interface BreakerReadout {
  id: string;
  status: BreakerStatus;
  failures: number;
  successes: number;
  /** Milliseconds until a retry is allowed; 0 when closed. */
  retryInMs: number;
  lastError?: string;
}

interface BreakerEntry {
  failures: number;
  successes: number;
  openedAt: number | null;
  lastError?: string;
}

export const FAILURE_THRESHOLD = 3;
export const COOLDOWN_MS = 60_000;

const entries = new Map<string, BreakerEntry>();

function entryFor(id: string): BreakerEntry {
  const existing = entries.get(id);
  if (existing) return existing;
  const created: BreakerEntry = { failures: 0, successes: 0, openedAt: null };
  entries.set(id, created);
  return created;
}

/** True when the provider is in its cooling-off window. */
export function isProviderOpen(id: string): boolean {
  const entry = entries.get(id);
  if (!entry || entry.openedAt === null) return false;
  if (Date.now() - entry.openedAt >= COOLDOWN_MS) {
    // Cooldown elapsed: allow exactly one probe. A failure re-opens immediately.
    entry.openedAt = null;
    entry.failures = FAILURE_THRESHOLD - 1;
    return false;
  }
  return true;
}

export function recordProviderResult(id: string, ok: boolean, error?: string): void {
  const entry = entryFor(id);

  if (ok) {
    entry.successes += 1;
    entry.failures = 0;
    entry.openedAt = null;
    return;
  }

  entry.failures += 1;
  if (error) entry.lastError = error;
  if (entry.failures >= FAILURE_THRESHOLD) entry.openedAt = Date.now();
}

export function providerBreaker(id: string): BreakerReadout {
  const entry = entryFor(id);
  const open = isProviderOpen(id);
  const retryInMs =
    entry.openedAt === null ? 0 : Math.max(0, COOLDOWN_MS - (Date.now() - entry.openedAt));

  return {
    id,
    status: open ? "open" : entry.failures > 0 ? "half-open" : "closed",
    failures: entry.failures,
    successes: entry.successes,
    retryInMs,
    ...(entry.lastError ? { lastError: entry.lastError } : {}),
  };
}

export function breakerSnapshot(ids: string[]): BreakerReadout[] {
  return ids.map(providerBreaker);
}

/** Test hook: forget every breaker so a suite starts from a clean process. */
export function resetBreakers(): void {
  entries.clear();
}
