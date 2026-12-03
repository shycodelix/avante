import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { isArticle } from "@/lib/validation";
import type { Article } from "@/lib/types";

/**
 * Unpublished stories, read from disk.
 *
 * A draft is a plain JSON file in `content/drafts` with exactly the `Article`
 * shape, so the preview renders through the same template as a published story
 * and a draft that previews correctly will publish correctly. Nothing here is
 * reachable in production: `/preview/*` requires draft mode, and the sitemap,
 * feeds and search index only read the content adapter.
 *
 * `DRAFT_DIR` exists for tests; the default is the repo folder.
 */
const DRAFT_DIR = process.env.DRAFT_DIR ?? path.join(process.cwd(), "content", "drafts");

async function readDraftFile(file: string): Promise<Article | null> {
  try {
    const raw = await readFile(path.join(DRAFT_DIR, file), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!isArticle(parsed)) {
      console.warn(`[drafts] ${file} does not match the Article shape, skipping`);
      return null;
    }
    return parsed as Article;
  } catch (error) {
    console.warn(
      `[drafts] could not read ${file}:`,
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

/** Every valid draft, newest first. A missing folder is an empty list. */
export async function getDrafts(): Promise<Article[]> {
  let files: string[];
  try {
    files = (await readdir(DRAFT_DIR)).filter((file) => file.endsWith(".json"));
  } catch {
    return [];
  }

  const drafts = await Promise.all(files.map(readDraftFile));
  return drafts
    .filter((draft): draft is Article => draft !== null)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export async function getDraft(slug: string): Promise<Article | undefined> {
  const drafts = await getDrafts();
  return drafts.find((draft) => draft.slug === slug);
}
