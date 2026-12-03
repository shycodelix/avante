import { getArticles } from "@/lib/content";
import { articleImage } from "@/lib/images";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 600;
export const dynamic = "force-static";

/**
 * JSON Feed 1.1 for readers and automation that prefer JSON to RSS.
 *
 * Built from the same adapter, ordering and URLs as `/news/feed.xml`, `/news`
 * and the sitemap, so the three can never disagree about what is published.
 * `content_text` carries the story body so a consumer does not need a second
 * request, and images use the same brand-card fallback as the share cards.
 */
export async function GET() {
  const articles = await getArticles();

  const feed = {
    version: "https://jsonfeed.org/version/1.1",
    title: `${SITE_NAME} — Newsroom`,
    home_page_url: `${SITE_URL}/news`,
    feed_url: `${SITE_URL}/news/feed.json`,
    description: "Reporting, league news and features from the Avante desk.",
    language: "en-PH",
    icon: absoluteUrl("/images/brand-card.jpg"),
    authors: [{ name: SITE_NAME, url: SITE_URL }],
    items: articles.map((article) => {
      const image = articleImage(article);
      const url = absoluteUrl(`/news/${article.slug}`);

      return {
        id: url,
        url,
        title: article.title,
        summary: article.dek,
        content_text: article.blocks
          .flatMap((block) => [
            ...(block.heading ? [block.heading] : []),
            ...block.paragraphs,
            ...(block.quote ? [`“${block.quote.text}” — ${block.quote.attribution}`] : []),
          ])
          .join("\n\n"),
        image: absoluteUrl(image.src),
        date_published: article.publishedAt,
        authors: [{ name: article.author.name }],
        tags: [article.category, ...article.tags],
        language: "en-PH",
      };
    }),
  };

  return new Response(JSON.stringify(feed, null, 2), {
    headers: {
      "content-type": "application/feed+json; charset=utf-8",
      // Same window as the RSS feed; the two are rebuilt by the same ISR pass.
      "cache-control": "public, s-maxage=600, stale-while-revalidate=1800",
    },
  });
}
