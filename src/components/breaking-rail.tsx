import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import { getArticleBadge } from "@/lib/content";
import { formatDate, formatTime } from "@/lib/format";
import type { Article } from "@/lib/types";

/**
 * The breaking rail that sits beside the lead story.
 *
 * Ordered newest first and trimmed to five, because a rail long enough to scroll
 * is no longer a rail. Each entry carries the badge for the kind of claim it
 * makes; a story with no badge shows its section instead of inventing one.
 */
export function BreakingRail({
  articles,
  label = "Breaking",
}: {
  articles: Article[];
  label?: string;
}) {
  if (articles.length === 0) return null;

  return (
    <aside aria-label={label} className="border-t border-bone/15 pt-4 lg:border-t-0 lg:pt-0">
      <div className="flex items-baseline justify-between gap-3 border-b border-bone/15 pb-2">
        <h2 className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-bone/50">
          <span className="h-1.5 w-1.5 bg-live" aria-hidden />
          {label}
        </h2>
        <Link href="/news" className="text-[10px] text-bone/30 transition-colors hover:text-bone">
          All
        </Link>
      </div>

      <ol className="divide-y divide-bone/10">
        {articles.map((article, index) => {
          const badge = getArticleBadge(article);

          return (
            <li key={article.id} className="py-3 first:pt-3 last:pb-0">
              <Link href={`/news/${article.slug}`} className="group block">
                <div className="flex items-center gap-2 text-[10px] text-bone/35">
                  <span className="tnum">{String(index + 1).padStart(2, "0")}</span>
                  {badge ? (
                    <StatusBadge status={badge} />
                  ) : (
                    <span className="text-cobalt/80">News</span>
                  )}
                  <span className="ml-auto tnum">
                    {formatTime(article.publishedAt)}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] leading-snug text-bone/85 transition-colors group-hover:text-bone">
                  <span className="decoration-cobalt/50 decoration-1 underline-offset-4 group-hover:underline">
                    {article.title}
                  </span>
                </p>
                <p className="mt-1 text-[10px] text-bone/30">
                  {article.author.name} · {formatDate(article.publishedAt)}
                </p>
              </Link>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
