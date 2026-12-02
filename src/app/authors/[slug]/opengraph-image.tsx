import { getAuthor } from "@/lib/authors";
import { editorialSocialImage } from "@/lib/editorial-social-image";
import { brandImage } from "@/lib/og";

export const alt = "Avante Esports author profile card";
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
  const author = await getAuthor(slug);
  if (!author) return brandImage();

  return editorialSocialImage({
    title: author.name,
    kicker: "Avante newsroom · author",
    description: `${author.role} · ${author.articles.length} ${author.articles.length === 1 ? "story" : "stories"} on the desk.`,
    byline: "Author profile",
    image: author.avatarUrl,
    imageAlt: `${author.name}, Avante Esports author`,
    initials: author.name,
  });
}
