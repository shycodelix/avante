import type { MetadataRoute } from "next";

import { getAvailability } from "@/lib/availability";
import { getArticles, getContentUpdatedAt } from "@/lib/content";
import { getProTeams } from "@/lib/esports/sync";
import { articleImage } from "@/lib/images";
import { SITE_URL } from "@/lib/site";

/**
 * Only sections that currently hold verified data are advertised. A hub with an
 * empty upstream dataset stays out of the sitemap until it has something real to
 * index, so search engines are not walked into a wall of empty states.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [availability, articles, updatedAt, teams] = await Promise.all([
    getAvailability(),
    getArticles(),
    getContentUpdatedAt(),
    getProTeams(),
  ]);

  const lastModified = updatedAt ? new Date(updatedAt) : undefined;
  const teamUpdated = teams[0]?.updatedAt ? new Date(teams[0].updatedAt) : undefined;

  const hubs: { path: string; priority: number; available: boolean }[] = [
    { path: "", priority: 1, available: true },
    { path: "/news", priority: 0.9, available: availability.news },
    { path: "/teams", priority: 0.9, available: availability.teams },
    { path: "/matches", priority: 0.9, available: availability.matches },
    { path: "/leagues", priority: 0.8, available: availability.leagues },
    { path: "/transfers", priority: 0.8, available: availability.transfers },
    { path: "/cosplay", priority: 0.7, available: availability.cosplay },
    { path: "/events", priority: 0.7, available: availability.events },
    { path: "/gaming-tech", priority: 0.7, available: availability.gamingTech },
  ];

  return [
    ...hubs
      .filter((hub) => hub.available)
      .map((hub) => ({
        url: `${SITE_URL}${hub.path}`,
        changeFrequency: "daily" as const,
        priority: hub.priority,
        lastModified,
      })),
    ...teams.map((team) => ({
      url: `${SITE_URL}/teams/${team.slug}`,
      lastModified: teamUpdated,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...articles.map((article) => ({
      url: `${SITE_URL}/news/${article.slug}`,
      lastModified: new Date(article.publishedAt),
      changeFrequency: "weekly" as const,
      priority: 0.6,
      // Image entries let a crawler pick the same photograph the share card
      // uses. The brand-card fallback is included on purpose: it is the image
      // the story actually shows when it has no photo of its own.
      images: [`${SITE_URL}${articleImage(article).src}`],
    })),
  ];
}
