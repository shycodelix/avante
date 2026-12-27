/* Adapter for the whole MIT sindresorhus/p-map part in vendor/p-map.
   No vendor code is copied into MIT source. */
import pMapBase from "../../../vendor/p-map/index.js";

/** Run `worker` over `items` with at most floor(limit) in flight, preserving order. */
export async function mapPool(items, limit, worker) {
  const list = Array.from(items);
  if (!Number.isFinite(limit) || limit < 1) throw new RangeError("limit must be at least 1");
  if (list.length === 0) return [];
  return pMapBase(list, worker, { concurrency: Math.max(1, Math.floor(limit)) });
}
