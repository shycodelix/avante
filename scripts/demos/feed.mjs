import { stripTags, parseFeed } from "../../packages/feed/index.js";
export default function run() {
  const rows = parseFeed("<rss><channel><item><title>Hello &amp; bye</title><link>https://example.com/x</link><pubDate>Wed, 01 Jan 2026 00:00:00 GMT</pubDate></item></channel></rss>", { source: "demo", fetchedAt: "2026-01-01T00:00:00Z" });
  return `strip=${stripTags("<b>Hello</b>")}; items=${rows.length}; title=${rows[0]?.title}`;
}
