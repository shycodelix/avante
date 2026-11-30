/**
 * Headless WordPress reads.
 *
 * Everything is served through the REST API and cached with ISR, so editors can
 * publish from wp-admin and readers get a static-speed page. A CMS that is down
 * returns an empty list rather than an error: the desk's own articles still
 * render, and the newsroom never blanks because another box is offline.
 */

import type { Article } from "@/lib/types";

import { wordpressConfig, wordpressEnabled } from "./config";
import { mapWordPressPost } from "./normalize";

const POSTS_PATH = "wp-json/wp/v2/posts";

async function request(query: string): Promise<unknown> {
  const base = wordpressConfig.apiUrl;
  if (!base) return undefined;

  try {
    const response = await fetch(`${base}/${POSTS_PATH}${query}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: wordpressConfig.revalidateSeconds, tags: ["wordpress:posts"] },
    });
    if (!response.ok) return undefined;
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
}

export function wordpressConfigured(): boolean {
  return wordpressEnabled();
}

/** The latest published posts, mapped onto the newsroom's own model. */
export async function fetchWordPressArticles(limit = wordpressConfig.perPage): Promise<Article[]> {
  if (!wordpressEnabled()) return [];

  const payload = await request(
    `?per_page=${Math.max(1, Math.min(limit, 100))}&_embed=1&orderby=date&order=desc`,
  );
  if (!Array.isArray(payload)) return [];

  return payload
    .map(mapWordPressPost)
    .filter((article): article is Article => article !== null);
}

export async function fetchWordPressArticle(slug: string): Promise<Article | undefined> {
  if (!wordpressEnabled() || !slug) return undefined;

  const payload = await request(`?slug=${encodeURIComponent(slug)}&_embed=1`);
  if (!Array.isArray(payload) || payload.length === 0) return undefined;

  return mapWordPressPost(payload[0]) ?? undefined;
}

/** Slugs only, for the sitemap and for pre-rendering article routes. */
export async function fetchWordPressSlugs(): Promise<string[]> {
  if (!wordpressEnabled()) return [];

  const payload = await request("?per_page=100&_fields=slug&orderby=date&order=desc");
  if (!Array.isArray(payload)) return [];

  return payload
    .map((entry) => {
      if (typeof entry !== "object" || entry === null) return undefined;
      const slug = (entry as Record<string, unknown>).slug;
      return typeof slug === "string" && slug.trim() !== "" ? slug.trim() : undefined;
    })
    .filter((slug): slug is string => slug !== undefined);
}
