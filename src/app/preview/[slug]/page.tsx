import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";

import { ArticleBody } from "@/components/article-body";
import { CATEGORY_LABEL } from "@/components/article-card";
import { StatusBadge } from "@/components/status-badge";
import { getTitle } from "@/lib/content";
import { getDraft } from "@/lib/drafts";
import { formatDate } from "@/lib/format";
import { imageBlurProps } from "@/lib/images";

/**
 * Draft preview.
 *
 * Server-rendered on every request and gated on draft mode, so it can never be
 * statically generated, indexed or served to a reader. It deliberately renders
 * no share metadata, no JSON-LD and no related stories: a draft has no canonical
 * URL and must not be treated as published.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Draft preview",
  robots: { index: false, follow: false, nocache: true },
};

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!(await draftMode()).isEnabled) notFound();

  const { slug } = await params;
  const draft = await getDraft(slug);
  if (!draft) notFound();

  const titles = draft.titleIds
    .map((id) => getTitle(id))
    .filter((title): title is NonNullable<typeof title> => Boolean(title));

  return (
    <article>
      <div className="border-b border-live/40 bg-live/10">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 py-2 text-[11px]">
          <span className="flex items-center gap-2 text-bone">
            <span className="h-1.5 w-1.5 rounded-full bg-live" aria-hidden />
            Draft preview · not published, not indexed, not in any feed
          </span>
          <Link
            href="/api/draft/disable"
            prefetch={false}
            className="text-bone/75 underline underline-offset-4 transition-colors hover:text-bone"
          >
            Exit preview
          </Link>
        </div>
      </div>

      <header className="relative overflow-hidden border-b border-bone/10">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" aria-hidden />
        <div className="wrap relative py-10 md:py-14">
          <Link
            href="/news"
            className="inline-flex items-center gap-2 text-[11px] text-bone/59 transition-colors hover:text-bone"
          >
            <span aria-hidden>←</span> Newsroom
          </Link>

          <div className="mt-7 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-cobalt-text">{CATEGORY_LABEL[draft.category]}</span>
            {draft.sourcing && (
              <StatusBadge
                status={draft.sourcing === "sources" ? "sources" : draft.sourcing}
              />
            )}
            {titles.map((title) => (
              <span
                key={title.id}
                className="border border-bone/15 px-2 py-0.5 text-[10px] text-bone/61"
              >
                {title.short}
              </span>
            ))}
          </div>

          <h1 className="display-xl mt-4 max-w-4xl">{draft.title}</h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-bone/69">
            {draft.dek}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-bone/10 pt-4 text-[11px] text-bone/59">
            <span>
              {draft.author.name} · {draft.author.role}
            </span>
            <time dateTime={draft.publishedAt}>{formatDate(draft.publishedAt)}</time>
            <span>{draft.readMinutes} min read</span>
          </div>
        </div>
      </header>

      {draft.image && (
        <div className="wrap mt-8">
          <div className="relative aspect-[16/9] overflow-hidden border border-bone/10 bg-ink-3">
            <Image
              src={draft.image}
              alt={draft.imageAlt ?? ""}
              fill
              priority
              sizes="(min-width: 1280px) 1184px, 100vw"
              {...imageBlurProps(draft.image)}
              className="object-cover"
            />
          </div>
          {draft.imageAlt && (
            <p className="mt-2 text-[10px] text-bone/55">{draft.imageAlt}</p>
          )}
        </div>
      )}

      <ArticleBody article={draft} titles={titles} />
    </article>
  );
}
