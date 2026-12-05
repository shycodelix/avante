import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { getAuthors } from "@/lib/authors";
import { openGraphBase, twitterBase } from "@/lib/site";

export const metadata: Metadata = {
  title: "Authors — every byline on the desk",
  description:
    "Every reporter and writer whose byline appears on an Avante Esports story, with their coverage in one place.",
  alternates: { canonical: "/authors" },
  openGraph: openGraphBase("/authors"),
  twitter: twitterBase({ url: "/twitter-image", alt: "Every byline on the desk — Avante Esports" }),
};

export const revalidate = 300;

export default async function AuthorsPage() {
  const authors = await getAuthors();
  const total = authors.reduce((sum, author) => sum + author.articles.length, 0);

  return (
    <>
      <PageHeader
        label="Authors"
        title={
          <>
            The bylines
            <br />
            behind the wire.
          </>
        }
        description="Every writer on the desk, with the stories filed under their name. A byline is taken from the story itself, so this list cannot drift from it."
        meta={[
          { label: "Authors", value: String(authors.length) },
          { label: "Stories", value: String(total) },
        ]}
      />

      <div className="wrap py-12 md:py-16">
        {authors.length === 0 ? (
          <p className="border border-bone/10 px-4 py-6 text-[12px] text-bone/45">
            No bylines yet. Stories appear here once they carry an author.
          </p>
        ) : (
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {authors.map((author) => (
              <li key={author.slug} className="border-b border-bone/10">
                <Link
                  href={`/authors/${author.slug}`}
                  className="group flex items-baseline justify-between gap-4 py-4"
                >
                  <span className="min-w-0">
                    <span className="block text-[15px] text-bone transition-colors group-hover:text-cobalt-2">
                      {author.name}
                    </span>
                    <span className="block text-[11px] text-bone/40">{author.role}</span>
                  </span>
                  <span className="shrink-0 text-[11px] text-bone/35 tnum">
                    {author.articles.length}{" "}
                    {author.articles.length === 1 ? "story" : "stories"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
