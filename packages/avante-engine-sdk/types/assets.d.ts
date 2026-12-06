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
}

export interface AssetPool {
  use(validation: CatalogValidation): number;
  entry(id: string): CatalogEntry | null;
  request(id: string, options?: { priority?: number }): AssetHandle;
  pump(frame?: { items?: number; bytes?: number }): { started: number; bytes: number; queued: number };
  release(id: string): boolean;
  seed(id: string, value: unknown): boolean;
  stats(): AssetPoolStats;
  dispose(): void;
}

export declare function createAssetPool(options: AssetPoolOptions): AssetPool;
