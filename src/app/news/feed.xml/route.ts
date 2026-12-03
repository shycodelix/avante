import { getArticles } from "@/lib/content";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 600;
export const dynamic = "force-static";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * RSS 2.0 feed for the newsroom.
 *
 * Same source, ordering and URLs as `/news` and the sitemap, so a reader can
 * never see a story the site does not have. `atom:link rel="self"` lets
 * aggregators treat the feed as canonical.
 */
export async function GET() {
  const articles = await getArticles();
  const updated = articles[0]?.publishedAt ?? new Date().toISOString();

  const items = articles
    .map((article) => {
      const url = absoluteUrl(`/news/${article.slug}`);
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(article.publishedAt).toUTCString()}</pubDate>
      <category>${escapeXml(article.category)}</category>
      <description>${escapeXml(article.dek)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_NAME)} — Newsroom</title>
    <link>${SITE_URL}/news</link>
    <atom:link href="${SITE_URL}/news/feed.xml" rel="self" type="application/rss+xml" />
    <description>Reporting, league news and features from the Avante desk.</description>
    <language>en-ph</language>
    <lastBuildDate>${new Date(updated).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, s-maxage=600, stale-while-revalidate=1800",
    },
  });
}
