import { getArticles } from "@/lib/content";
import type { Article } from "@/lib/types";

/**
 * Author pages, derived from the byline on each story.
 *
 * There is no author table: the name and role on the article are the source, so
 * a writer's page lists exactly the stories that carry their byline and cannot
 * drift from the desk.
 */

export function authorSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface AuthorProfile {
  slug: string;
  name: string;
  role: string;
  articles: Article[];
}

function group(articles: Article[]): AuthorProfile[] {
  const bySlug = new Map<string, AuthorProfile>();

  for (const article of articles) {
    const slug = authorSlug(article.author.name);
    if (!slug) continue;

    const profile = bySlug.get(slug) ?? {
      slug,
      name: article.author.name,
      role: article.author.role,
      articles: [],
    };
    profile.articles.push(article);
    bySlug.set(slug, profile);
  }

  return Array.from(bySlug.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getAuthors(): Promise<AuthorProfile[]> {
  return group(await getArticles());
}

export async function getAuthor(slug: string): Promise<AuthorProfile | undefined> {
  const wanted = authorSlug(slug);
  return group(await getArticles()).find((author) => author.slug === wanted);
}
