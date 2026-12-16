import { credit, hasRenderableRows, TTL_MS } from "../../packages/datasource/index.js";
export default function run() {
  const row = { ...credit({ source: "rss", sourceUrl: "https://example.com/a", publishedAt: "2026-01-01T00:00:00Z" }), fetchedAt: new Date().toISOString() };
  return `credit ${row.source}; renderable=${hasRenderableRows([row], { ttlMs: TTL_MS.news })}; ttl keys=${Object.keys(TTL_MS).length}`;
}
