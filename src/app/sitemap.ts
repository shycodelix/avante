import type { MetadataRoute } from "next";

import { getAuthors } from "@/lib/authors";
import { getArticles, getTeams, transfersAvailable } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

const HUBS: { path: string; priority: number }[] = [
  { path: "", priority: 1 },
  { path: "/news", priority: 0.9 },
  { path: "/matches", priority: 0.9 },
  { path: "/tournaments", priority: 0.9 },
  { path: "/transfers", priority: 0.8 },
  { path: "/stats", priority: 0.8 },
  { path: "/about", priority: 0.8 },
  { path: "/teams", priority: 0.7 },
  { path: "/authors", priority: 0.6 },
  { path: "/leagues", priority: 0.8 },
  { path: "/cosplay", priority: 0.7 },
  { path: "/events", priority: 0.7 },
  { path: "/gaming-tech", priority: 0.7 },
];

/**
 * The catalogue id whose page is the VALORANT division page, and the path that
 * page declares as its canonical. Listing both would submit one page twice, so
 * the division is listed once, under the path its canonical names.
 */
const DIVISION_CATALOGUE_ID = "avante-val";
const DIVISION_PATH = "/teams/avante-esports";

/**
 * Hubs plus every story, from the desk's own file and the CMS alike.
 *
 * `/account` is deliberately absent: it is a private page and is disallowed in
 * `robots.ts` as well.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, authors] = await Promise.all([getArticles(), getAuthors()]);
  const now = new Date();
  const transfers = transfersAvailable();
  const hubs = transfers ? HUBS : HUBS.filter((hub) => hub.path !== "/transfers");

  return [
    ...hubs.map((hub) => ({
      url: `${SITE_URL}${hub.path}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: hub.priority,
    })),
    ...articles.map((article) => ({
      url: `${SITE_URL}/news/${article.slug}`,
      lastModified: new Date(article.updatedAt ?? article.publishedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...getTeams()
      .filter((team) => team.id !== DIVISION_CATALOGUE_ID)
      .map((team) => ({
        url: `${SITE_URL}/teams/${team.id}`,
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.5,
      })),
    {
      url: `${SITE_URL}${DIVISION_PATH}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.6,
    },
    ...authors.map((author) => ({
      url: `${SITE_URL}/authors/${author.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];
}
