import type { Article } from "@/lib/types";
import { absoluteUrl, DISCORD_INVITE, SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * Structured data.
 *
 * Every field is taken from the same source the canonical link and Open Graph
 * tags use, so the schema can never drift from the page metadata: `url` is the
 * canonical path, `headline`/`description` are the OG title/description, and
 * `datePublished` is the OG published time.
 */
export function newsArticleJsonLd(article: Article) {
  const canonical = `/news/${article.slug}`;
  const modified = article.updatedAt ?? article.publishedAt;

  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.dek,
    url: absoluteUrl(canonical),
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(canonical) },
    datePublished: article.publishedAt,
    dateModified: modified,
    inLanguage: "en-PH",
    articleSection: article.category,
    ...(article.tags.length > 0 ? { keywords: article.tags.join(", ") } : {}),
    ...(article.image
      ? {
          image: [absoluteUrl(article.image)],
          thumbnailUrl: absoluteUrl(article.image),
        }
      : {}),
    author: {
      "@type": "Person",
      name: article.author.name,
      jobTitle: article.author.role,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      email: "avanteesports@gmail.com",
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/brand/avante-mark.svg"),
      },
    },
  };
}

export interface Crumb {
  name: string;
  path: string;
}

/** BreadcrumbList for an article or hub page. */
export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

/** The publishing organisation, emitted once in the root layout. */
export function organisationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    email: "avanteesports@gmail.com",
    logo: absoluteUrl("/brand/avante-logo-white.svg"),
    description:
      "Cebu-born esports media house: a newsroom, a creative studio, a talent agency and an event platform for Philippine esports.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Cebu",
      addressCountry: "PH",
    },
    sameAs: [
      "https://www.facebook.com/avanteesports.gg",
      "https://www.instagram.com/avanteesports.gg",
      "https://www.threads.com/@avanteesports.gg",
      "https://www.tiktok.com/@avanteesports.gg",
      DISCORD_INVITE,
    ],
  };
}
