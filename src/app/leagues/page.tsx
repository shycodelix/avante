import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { canonicalPath, openGraphBase } from "@/lib/site";

export const metadata: Metadata = {
  title: "Leagues & standings",
  description:
    "Standings appear only when a connected esports provider supplies league tables.",
  alternates: { canonical: canonicalPath("/leagues") },
  openGraph: openGraphBase("/leagues"),
};

export const dynamic = "force-dynamic";

export default function LeaguesPage() {
  return (
    <>
      <PageHeader
        label="Leagues"
        title={
          <>
            Standings,
            <br />
            when the feed has them.
          </>
        }
        description="No connected provider currently supplies league standings."
        meta={[{ label: "Standings source", value: "Not connected" }]}
      />

      <div className="wrap py-12 md:py-16">
        <div className="border border-bone/15 bg-ink-2 p-8">
          <h2 className="display-lg">No standings data available.</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-bone/55">
            Editorial tables and placeholder circuits are no longer shown. Use
            the provider-backed tournament and match feeds instead.
          </p>
          <div className="mt-6 flex flex-wrap gap-5 text-[12px]">
            <Link
              href="/tournaments"
              className="border-b border-bone/25 pb-1 text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
            >
              Browse tournaments
            </Link>
            <Link
              href="/matches"
              className="border-b border-bone/25 pb-1 text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
            >
              View matches
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
