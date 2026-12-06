/* Hand-written declarations for `../src/assets.js`. */

export declare const CATALOG_FORMAT: string;
export declare const CATALOG_VERSION: number;
export declare const LICENSES: readonly string[];
export declare const KINDS: readonly string[];

export interface CatalogEntry {
  id: string;
  url: string;
  kind: string;
  bytes: number;
  digest: string;
  tags?: string[];
  /** The credit line a shipped catalogue owes, e.g. "Kenney (CC0)". */
  attribution?: string;
}

export interface Catalog {
  format: string;
  version: number;
  license: string;
  entries: CatalogEntry[];
}

export interface CatalogValidation {
  ok: boolean;
  errors: string[];
  catalog: Catalog | null;
  byId: Map<string, CatalogEntry>;
}

export declare function validateCatalog(input: unknown): CatalogValidation;

export interface ProceduralAsset {
  id: string;
  kind: string;
  tags: string[];
  procedural: true;
  bytes: 0;
}

export declare function proceduralFallback(entry: CatalogEntry): ProceduralAsset;

export interface AssetHandle<T = unknown> {
  id: string;
  entry: CatalogEntry | null;
  promise: Promise<T>;
  cancel(): boolean;
}

export interface AssetPoolOptions {
  load: (entry: CatalogEntry, signal: AbortSignal) => Promise<unknown>;
  budget?: { perFrame?: number; bytesPerFrame?: number; maxConcurrent?: number };
  cacheBudgetBytes?: number;
  fallback?: boolean;
  /** Injected clock, for deterministic latency tests. Defaults to `Date.now`. */
  now?: () => number;
}

export interface AssetPoolStats {
  queued: number;
  inflight: number;
  entries: number;
  cached: number;
  failed: number;
  bytes: number;
  hits: number;
  misses: number;
  deduped: number;
  failures: number;
  cancelled: number;
  /** Load durations: p50 and p95 in milliseconds, over the last 128 loads. */
  latency: { p50: number; p95: number; samples: number };
}

export interface AssetPool {
  use(validation: CatalogValidation): number;
  entry(id: string): CatalogEntry | null;
  request(id: string, options?: { priority?: number }): AssetHandle;
  pump(frame?: { items?: number; bytes?: number; deadlineMs?: number }): {
    started: number;
    bytes: number;
    queued: number;
    elapsedMs: number;
  };
  release(id: string): boolean;
  seed(id: string, value: unknown): boolean;
  /** One line per settled asset that carries an `attribution`, deduplicated. */
  credits(): { id: string; attribution: string; license: string | null; url: string }[];
  /** Ready to render: a heading and one credited line per settled asset. */
  creditsBlock(options?: { heading?: string }): { heading: string; lines: string[] };
  stats(): AssetPoolStats;
  dispose(): void;
}

export declare function createAssetPool(options: AssetPoolOptions): AssetPool;
