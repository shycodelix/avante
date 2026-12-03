import type { ProTeam } from "@/lib/esports/types";
import type { Article } from "@/lib/types";
import { articleImage } from "@/lib/images";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * NewsArticle JSON-LD for a story.
 *
 * Every field is taken from the same source the canonical link and Open Graph
 * tags use, so the schema can never drift from the page metadata: `url` is the
 * canonical path, `headline`/`description` are the OG title/description,
 * `datePublished` is the OG published time, and `image` is the picture the
 * `og:image` tag advertises — the story's own photo, or the brand card.
 *
 * The author and publisher are entities with stable `@id`s that match the
 * Organization node the root layout emits, so a crawler resolves one
 * organisation rather than a new anonymous publisher per page. `speakable`
 * points at the headline and the lede, which is what a screen reader or voice
 * assistant should read first.
 */
export function newsArticleJsonLd(article: Article) {
  const canonical = `/news/${article.slug}`;
  const image = articleImage(article);
  const authorId = `${SITE_URL}/#author-${article.author.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}`;

  const wordCount = article.blocks.reduce(
    (total, block) =>
      total +
      block.paragraphs.join(" ").split(/\s+/).filter(Boolean).length +
      (block.heading ? block.heading.split(/\s+/).filter(Boolean).length : 0),
    0,
  );

  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.dek,
    url: absoluteUrl(canonical),
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(canonical) },
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    inLanguage: "en-PH",
    articleSection: article.category,
    isAccessibleForFree: true,
    wordCount,
    ...(article.tags.length > 0 ? { keywords: article.tags.join(", ") } : {}),
    image: [absoluteUrl(image.src)],
    thumbnailUrl: absoluteUrl(image.src),
    author: {
      "@type": "Person",
      "@id": authorId,
      name: article.author.name,
      jobTitle: article.author.role,
      worksFor: {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
      },
    },
    publisher: {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/icon.svg"),
        width: 512,
        height: 512,
      },
    },
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "article section:first-of-type p"],
    },
  };
}
