import { getArticles } from "@/lib/content";
import { absoluteUrl, SITE_NAME } from "@/lib/site";

/**
 * `GET /feed.xml` — the newsroom as RSS 2.0.
 *
 * Same read boundary as `/news`: the desk's own file plus whatever the CMS
 * returns. A feed reader gets the same fifty stories a crawler would, with the
 * desk's own timestamps, and no campaign parameters on the links.
 */
export const revalidate = 600;

const LIMIT = 50;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const articles = await getArticles({ limit: LIMIT });
  const latest = articles[0]?.updatedAt ?? articles[0]?.publishedAt;

  const items = articles
    .map((article) => {
      const url = absoluteUrl(`/news/${article.slug}`);
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${new Date(article.publishedAt).toUTCString()}</pubDate>
      <category>${escapeXml(article.category)}</category>
      <dc:creator>${escapeXml(article.author.name)}</dc:creator>
      <description>${escapeXml(article.dek)}</description>
    </item>`;
    })
    .join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(SITE_NAME)} — newsroom</title>
    <link>${absoluteUrl("/news")}</link>
    <atom:link href="${absoluteUrl("/feed.xml")}" rel="self" type="application/rss+xml" />
    <description>Every story from the Avante Esports desk, newest first.</description>
    <language>en-ph</language>
    <copyright>${escapeXml(SITE_NAME)}</copyright>
    <ttl>10</ttl>
    <image>
      <url>${absoluteUrl("/brand/avante-logo-white.svg")}</url>
      <title>${escapeXml(SITE_NAME)}</title>
      <link>${absoluteUrl("/")}</link>
    </image>
${latest ? `    <lastBuildDate>${new Date(latest).toUTCString()}</lastBuildDate>\n` : ""}${items}
  </channel>
</rss>
`;

  return new Response(body, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
    },
  });
}
