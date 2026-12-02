import { getArticleBySlug } from "@/lib/content";
import { brandImage } from "@/lib/og";
import { editorialSocialImage } from "@/lib/editorial-social-image";

export const alt = "Avante Esports newsroom story card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const runtime = "nodejs";
export const revalidate = 300;

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return brandImage();

  return editorialSocialImage({
    title: article.title,
    kicker: `${article.category} · Avante newsroom`,
    description: article.dek,
    byline: `By ${article.author.name}`,
    image: article.seo?.ogImage ?? article.image,
    imageAlt: article.imageAlt ?? article.title,
  });
}
