import Link from "next/link";

import { CATEGORY_LABEL } from "@/components/article-card";
import type { Article, GameTitle } from "@/lib/types";

/**
 * The body of a story: blocks, tags and the filing sidebar.
 *
 * Shared by the published article route and the draft preview so a preview
 * cannot drift from what the story will look like once it is live. The header,
 * share metadata and related-stories rail stay with the published page.
 */
export function ArticleBody({
  article,
  titles,
}: {
  article: Article;
  titles: GameTitle[];
}) {
  return (
    <div className="wrap grid gap-10 py-12 md:py-16 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div className="space-y-8">
          {article.blocks.map((block, index) => (
            <section key={index}>
              {block.heading && (
                <h2 className="mb-3 font-display text-2xl leading-tight tracking-[-0.03em] text-bone">
                  {block.heading}
                </h2>
              )}
              <div className="space-y-4">
                {block.paragraphs.map((paragraph, paragraphIndex) => (
                  <p
                    key={paragraphIndex}
                    className="text-[15px] leading-[1.75] text-bone/78"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
              {block.quote && (
                <blockquote className="mt-6 border-l border-chrome pl-5">
                  <p className="font-display text-[clamp(1.15rem,1.9vw,1.5rem)] leading-[1.3] tracking-[-0.02em] text-bone">
                    “{block.quote.text}”
                  </p>
                  <footer className="mt-3 text-[11px] text-bone/59">
                    {block.quote.attribution}
                  </footer>
                </blockquote>
              )}
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-1.5 border-t border-bone/10 pt-6">
          {article.tags.map((tag) => (
            <Link
              key={tag}
              href={`/news?q=${encodeURIComponent(tag)}`}
              className="border border-bone/15 px-2 py-1 text-[10px] text-bone/63 transition-colors hover:border-bone/40 hover:text-bone"
            >
              {tag}
            </Link>
          ))}
        </div>
      </div>

      <aside className="lg:col-span-3 lg:col-start-10">
        <div className="border-t border-bone/15 pt-4 lg:sticky lg:top-24">
          <h2 className="text-[10px] text-bone/57">Filed under</h2>
          <p className="mt-2 text-[12px] text-bone/69">
            {CATEGORY_LABEL[article.category]}
          </p>
          <h2 className="mt-6 text-[10px] text-bone/57">Titles</h2>
          <ul className="mt-2 space-y-1 text-[12px] text-bone/69">
            {titles.map((title) => (
              <li key={title.id}>
                <Link
                  href={`/news?title=${title.id}`}
                  className="transition-colors hover:text-bone"
                >
                  {title.name}
                </Link>
              </li>
            ))}
          </ul>
          <h2 className="mt-6 text-[10px] text-bone/57">Author</h2>
          <p className="mt-2 text-[12px] leading-relaxed text-bone/69">
            {article.author.name}
            <span className="mt-1 block text-bone/57">{article.author.role}</span>
          </p>
        </div>
      </aside>
    </div>
  );
}
