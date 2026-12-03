import type { Metadata } from "next";
import Link from "next/link";

import { allowedValue, canonicalPath, openGraphBase } from "@/lib/site";

import { ArticleCard } from "@/components/article-card";
import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import {
  getArticleCategories,
  getArticles,
  getContentUpdatedAt,
  getTitles,
} from "@/lib/content";
import { formatRelative } from "@/lib/format";
import type { ArticleCategory, TitleId } from "@/lib/types";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; title?: string; sort?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const canonical = canonicalPath("/news", {
    category: allowedValue(
      params.category,
      getArticleCategories().map((category) => category.value),
    ),
    title: allowedValue(params.title, getTitles().map((title) => title.id)),
    // Newest is the default ordering, so only the alternate one earns a URL.
    sort: allowedValue(params.sort, ["trending"] as const),
  });

  return {
    title: "Newsroom",
    description:
      "Every story from the Avante desk, newest first: league news, reports, interviews, features, guides and gaming & tech coverage.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical),
  };
}

export const revalidate = 120;

interface NewsPageProps {
  searchParams: Promise<{
    category?: string;
    title?: string;
    sort?: string;
    q?: string;
  }>;
}

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const params = await searchParams;
  const category = (params.category ?? "all") as ArticleCategory | "all";
  const titleId = (params.title ?? "all") as TitleId | "all";
  const sort = params.sort === "trending" ? "trending" : "newest";
  const q = params.q ?? "";

  const [articles, titles, updatedAt] = await Promise.all([
    getArticles({ category, titleId, sort, q }),
    Promise.resolve(getTitles()),
    getContentUpdatedAt(),
  ]);

  const [lead, ...rest] = articles;

  const current = {
    category: params.category,
    title: params.title,
    sort: sort === "trending" ? "trending" : undefined,
    q: q || undefined,
  };

  return (
    <>
      <PageHeader
        label="Newsroom"
        title={
          <>
            Every story,
            <br />
            newest first.
          </>
        }
        description="League announcements, transfer reports, long-form features and the guides we wish existed. Filter by section or by the title you follow."
        meta={[
          { label: "Matching stories", value: String(articles.length) },
          { label: "Updated", value: updatedAt ? formatRelative(updatedAt) : "Not yet" },
        ]}
      />

      <FilterBar
        basePath="/news"
        groups={[
          { key: "category", label: "Section", options: getArticleCategories() },
          {
            key: "title",
            label: "Title",
            options: [
              { value: "all", label: "All titles" },
              ...titles.map((title) => ({ value: title.id, label: title.short })),
            ],
          },
          {
            key: "sort",
            label: "Order",
            options: [
              { value: "newest", label: "Newest" },
              { value: "trending", label: "Trending" },
            ],
          },
        ]}
        current={current}
        searchPlaceholder="Search the newsroom"
        resultLabel={
          q
            ? `${articles.length} results for “${q}”`
            : `${articles.length} stories · reporting from Cebu and across the Philippines`
        }
      />

      <div className="wrap py-12 md:py-16">
        {articles.length === 0 ? (
          <EmptyState
            title="No verified stories currently available for this section"
            description={
              q || category !== "all" || titleId !== "all"
                ? "Nothing has been filed under this combination. Clear the filter to see the whole newsroom."
                : "The newsroom publishes only stories delivered by the configured CMS. Nothing has been delivered yet, so nothing is shown — no placeholder articles, no filler bylines."
            }
            links={[
              { href: "/news", label: "Reset the newsroom" },
              { href: "/", label: "Back to the studio" },
            ]}
          />
        ) : (
          <>
            {lead && <ArticleCard article={lead} variant="lead" />}

            <div className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>

            <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-bone/10 pt-5 text-[11px] text-bone/57">
              <span>
                Showing {articles.length} of {articles.length} stories in this view
              </span>
              <span>Newest first · times in PHT</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}
