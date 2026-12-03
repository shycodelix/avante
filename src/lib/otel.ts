/**
 * Minimal span recorder.
 *
 * A full OpenTelemetry SDK is a heavy dependency for four spans. This keeps the
 * shape an exporter expects — name, duration, status, attributes, timestamp — in
 * a bounded in-process ring, and `/api/esports/health` publishes the summary.
 * Swapping in an exporter later means reading `spanStats()` instead of this map.
 */

export interface SpanRecord {
  name: string;
  startedAt: string;
  durationMs: number;
  ok: boolean;
  attributes?: Record<string, string | number | boolean>;
  error?: string;
}

export interface SpanSummary {
  count: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  errors: number;
  recent: SpanRecord[];
}

const MAX_SPANS = 50;
const spans: SpanRecord[] = [];

function percentile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.floor(fraction * sorted.length));
  return sorted[index];
}

export async function withSpan<T>(
  name: string,
  run: () => Promise<T>,
  attributes?: Record<string, string | number | boolean>,
): Promise<T> {
  const startedAt = new Date().toISOString();
  const started = performance.now();

  try {
    const value = await run();
    push({
      name,
      startedAt,
      durationMs: Math.round(performance.now() - started),
      ok: true,
      ...(attributes ? { attributes } : {}),
    });
    return value;
  } catch (error) {
    push({
      name,
      startedAt,
      durationMs: Math.round(performance.now() - started),
      ok: false,
      ...(attributes ? { attributes } : {}),
      error: error instanceof Error ? error.message : "unknown error",
    });
    throw error;
  }
}

function push(record: SpanRecord): void {
  spans.push(record);
  if (spans.length > MAX_SPANS) spans.splice(0, spans.length - MAX_SPANS);
}

export function spanStats(): SpanSummary {
  const durations = spans.map((span) => span.durationMs).sort((a, b) => a - b);
  return {
    count: spans.length,
    p50Ms: percentile(durations, 0.5),
    p95Ms: percentile(durations, 0.95),
    maxMs: durations.at(-1) ?? 0,
    errors: spans.filter((span) => !span.ok).length,
    recent: spans.slice(-8).reverse(),
  };
}

/** Test hook. */
export function resetSpans(): void {
  spans.length = 0;
}
