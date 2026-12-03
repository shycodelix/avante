import type { Metadata } from "next";
import Link from "next/link";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";

import { getDrafts } from "@/lib/drafts";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Drafts",
  robots: { index: false, follow: false, nocache: true },
};

/** Index of everything in `content/drafts`, reachable only in draft mode. */
export default async function PreviewIndexPage() {
  if (!(await draftMode()).isEnabled) notFound();

  const drafts = await getDrafts();

  return (
    <div className="wrap py-16">
      <div className="border border-live/40 bg-live/10 px-4 py-2 text-[11px] text-bone">
        Draft mode · {drafts.length} unpublished {drafts.length === 1 ? "story" : "stories"}
      </div>

      <h1 className="display-xl mt-8">Drafts</h1>
      <p className="mt-3 max-w-xl text-sm text-bone/66">
        Files in <code className="text-bone/78">content/drafts</code>. They are not
        in the sitemap, the feeds, the search index or any published route.
      </p>

      {drafts.length === 0 ? (
        <p className="mt-10 border-t border-bone/10 pt-6 text-sm text-bone/61">
          No drafts yet. Create one with{" "}
          <code className="text-bone/78">npm run new:story -- --draft …</code>
        </p>
      ) : (
        <ul className="mt-10 border-t border-bone/10">
          {drafts.map((draft) => (
            <li key={draft.id} className="border-b border-bone/10 py-4">
              <Link
                href={`/preview/${draft.slug}`}
                className="flex flex-wrap items-baseline justify-between gap-3"
              >
                <span className="font-display text-xl leading-tight tracking-[-0.02em] text-bone">
                  {draft.title}
                </span>
                <span className="text-[11px] text-bone/59">
                  {draft.category} · {formatDate(draft.publishedAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/api/draft/disable"
        prefetch={false}
        className="mt-10 inline-flex border-b border-bone/25 pb-1 text-[12px] text-bone/75 transition-colors hover:border-cobalt hover:text-bone"
      >
        Exit preview
      </Link>
    </div>
  );
}
