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
  avatarUrl?: string;
  articles: Article[];
}

/**
 * Bylines are typed into the story file, so the same writer arrives in more than
 * one spelling and was splitting into two pages. These aliases keep one person on
 * one page: `Casva R.D.` was a typo for `Casval R.D.`, and `Jose Manuel
 * Miranda` is the same writer as `Jose Miranda`.
 */
const ALIASES: Record<string, string> = {
  "casva r.d.": "Casval R.D.",
  "casval r.d.": "Casval R.D.",
  "jose manuel miranda": "Jose Miranda",
  "jose miranda": "Jose Miranda",
  "avante esports": "Avante Esports",
};

function canonicalName(name: string): string {
  return ALIASES[name.trim().replace(/\s+/g, " ").toLowerCase()] ?? name.trim();
}

function group(articles: Article[]): AuthorProfile[] {
  const bySlug = new Map<string, AuthorProfile>();

  for (const article of articles) {
    const name = canonicalName(article.author.name);
    const slug = authorSlug(name);
    if (!slug) continue;

    const profile = bySlug.get(slug) ?? {
      slug,
      name,
      role: article.author.role,
      avatarUrl: article.author.avatarUrl,
      articles: [],
    };
    if (!profile.avatarUrl && article.author.avatarUrl) {
      profile.avatarUrl = article.author.avatarUrl;
    }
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
