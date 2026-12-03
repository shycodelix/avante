import { BLUR_DATA } from "@/lib/blur-data";
import type { Article } from "@/lib/types";

/**
 * Neutral brand card for stories that ship without a photograph.
 *
 * Composed from the approved key visual: the Avante wordmark (`Avante-v2.2WHITE.svg`)
 * over the brand's ink-flow background, with the broadcast-cobalt accent rule. It is
 * a brand asset, not reportage, so it never pretends to show the story.
 */
export const BRAND_CARD = {
  src: "/images/brand-card.jpg",
  alt: "Avante Esports wordmark on the brand's ink-black key visual",
  width: 1200,
  height: 630,
} as const;

/**
 * The image a story is shared and described with.
 *
 * Falls back to {@link BRAND_CARD} instead of borrowing an unrelated event photo,
 * so every story carries an `og:image` and a schema `image`.
 */
export function articleImage(article: Pick<Article, "image" | "imageAlt">): {
  src: string;
  alt: string;
} {
  return article.image
    ? { src: article.image, alt: article.imageAlt ?? "" }
    : { src: BRAND_CARD.src, alt: BRAND_CARD.alt };
}

/**
 * Blur placeholder props for a local photograph.
 *
 * Spread onto `next/image` so the frame paints the photo's own average colour
 * while the file loads, instead of the flat `bg-ink-3` block. The data URLs come
 * from `src/lib/blur-data.ts`; unknown (remote or newly added) sources simply
 * get no placeholder rather than a broken one.
 */
export function imageBlurProps(src: string): {
  placeholder?: "blur";
  blurDataURL?: string;
} {
  const blurDataURL = BLUR_DATA[src];
  return blurDataURL ? { placeholder: "blur", blurDataURL } : {};
}
