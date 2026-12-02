import Link from "next/link";

import { PageHeader } from "@/components/page-header";

/**
 * Rendered for every `notFound()` — an unknown team slug, an unknown author, a
 * team page whose source read nothing. It stays inside the site shell, so the
 * reader keeps the header, the ticker and the footer around the dead end.
 */
export default function NotFound() {
  return (
    <>
      <PageHeader
        label="404"
        title="This page is not here"
        description="The address may be mistyped, or the page was taken down. Live team pages appear only when their source answered, so a quiet provider can make a slug unreachable for a while."
      />
      <div className="wrap py-12 md:py-16">
        <p className="max-w-2xl text-sm leading-relaxed text-bone/55">
          Start again from the{" "}
          <Link
            href="/"
            className="text-bone underline decoration-bone/25 underline-offset-4 transition-colors hover:decoration-cobalt"
          >
            front page
          </Link>
          , read the latest coverage on{" "}
          <Link
            href="/news"
            className="text-bone underline decoration-bone/25 underline-offset-4 transition-colors hover:decoration-cobalt"
          >
            /news
          </Link>
          , or browse the{" "}
          <Link
            href="/teams"
            className="text-bone underline decoration-bone/25 underline-offset-4 transition-colors hover:decoration-cobalt"
          >
            team directory
          </Link>
          . Pressing <kbd className="border border-bone/20 px-1.5 py-0.5 text-[11px] tnum">⌘K</kbd>{" "}
          opens the site-wide search.
        </p>
      </div>
    </>
  );
}
