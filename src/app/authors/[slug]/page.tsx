import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ArticleCard } from "@/components/article-card";
import { PageHeader } from "@/components/page-header";
import { getAuthor, getAuthors } from "@/lib/authors";
import { absoluteUrl, openGraphBase, SITE_NAME, SITE_URL } from "@/lib/site";

interface AuthorPageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 300;

export async function generateStaticParams() {
  const authors = await getAuthors();
  return authors.map((author) => ({ slug: author.slug }));
}

export async function generateMetadata({ params }: AuthorPageProps): Promise<Metadata> {
  const { slug } = await params;
  const author = await getAuthor(slug);
  if (!author) {
    return { title: "Author not found", robots: { index: false, follow: true } };
  }

  const description = `${author.articles.length} ${
    author.articles.length === 1 ? "story" : "stories"
  } by ${author.name}, ${author.role} at Avante Esports.`;
  const cardUrl = `/authors/${author.slug}/opengraph-image`;
  const imageAlt = `${author.name} — Avante Esports author profile`;

  return {
    title: `${author.name} — coverage and reports`,
    description,
    alternates: { canonical: `/authors/${author.slug}` },
    openGraph: {
      ...openGraphBase(`/authors/${author.slug}`, "website"),
      title: `${author.name} · ${SITE_NAME}`,
      description,
      images: [
        { url: cardUrl, width: 1200, height: 630, alt: imageAlt },
        ...(author.avatarUrl ? [{ url: author.avatarUrl, alt: `${author.name}, author portrait` }] : []),
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${author.name} · ${SITE_NAME}`,
      description,
      images: [
        { url: `/authors/${author.slug}/twitter-image`, alt: imageAlt },
        ...(author.avatarUrl ? [{ url: author.avatarUrl, alt: `${author.name}, author portrait` }] : []),
      ],
    },
  };
}

export default async function AuthorPage({ params }: AuthorPageProps) {
  const { slug } = await params;
  const author = await getAuthor(slug);
  if (!author) notFound();

  // The byline is the whole record: a Person for search, and the stories in
  // the same order the newsroom lists them.
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    jobTitle: author.role,
    url: absoluteUrl(`/authors/${author.slug}`),
    ...(author.avatarUrl ? { image: author.avatarUrl } : {}),
    worksFor: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(person).replace(/</g, "\\u003c"),
        }}
      />

      <PageHeader
        label="Author"
        title={author.name}
        description={`${author.role} · every story filed under this byline, newest first.`}
        meta={[
          {
            label: "Stories",
            value: String(author.articles.length),
          },
          { label: "Desk", value: `${SITE_NAME}` },
        ]}
      />

      <div className="wrap py-12 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-bone/10 pb-6">
          <p className="text-[11px] text-bone/40">
            Bylines are matched from each story; nothing is entered here by hand.
          </p>
          <Link
            href="/authors"
            className="border border-bone/20 px-3 py-1.5 text-[11px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
          >
            All authors →
          </Link>
        </div>

        <div className="mt-8 border-t border-bone/10">
          {author.articles.map((article) => (
            <ArticleCard key={article.id} article={article} variant="compact" />
          ))}
        </div>

        <p className="mt-10 border-t border-bone/10 pt-5 text-[11px] text-bone/35">
          Every story is filed by{" "}
          <Link
            href={`/authors/${author.slug}`}
            className="underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
          >
            {author.name}
          </Link>
          . Contact the desk at{" "}
          <a
            href="mailto:avanteesports@gmail.com"
            className="underline decoration-bone/25 underline-offset-4 transition-colors hover:text-bone"
          >
            avanteesports@gmail.com
          </a>
          .
        </p>
      </div>
    </>
  );
}
