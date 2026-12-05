import type { Metadata } from "next";
import Link from "next/link";

import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { TransferLegend, TransferTracker } from "@/components/transfer-tracker";
import { getTitles, getTransferCounts, getTransfers, transfersAvailable } from "@/lib/content";
import { allowedValue, canonicalPath, openGraphBase, twitterBase } from "@/lib/site";
import type { TitleId, TransferStatus } from "@/lib/types";

const STATUSES: TransferStatus[] = ["confirmed", "verbal", "report", "rumour", "free-agent"];

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; status?: string; q?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const canonical = canonicalPath("/transfers", {
    title: allowedValue(params.title, getTitles().map((title) => title.id)),
    status: allowedValue(params.status, STATUSES),
  });

  return {
    title: "Transfers & roster moves",
    description:
      "Player transfers and roster changes across VALORANT, League of Legends, Dota 2, CS2 and Mobile Legends, with the reporting status and source behind every move.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical),
    twitter: twitterBase({
      url: "/twitter-image",
      alt: "Transfers & roster moves — Avante Esports",
    }),
  };
}

export const dynamic = "force-dynamic";

interface TransfersPageProps {
  searchParams: Promise<{ title?: string; status?: string; team?: string; q?: string }>;
}

export default async function TransfersPage({ searchParams }: TransfersPageProps) {
  const params = await searchParams;
  const titleId = (params.title ?? "all") as TitleId | "all";
  const status = (params.status ?? "all") as TransferStatus | "all";
  const q = params.q ?? "";

  const [moves, counts, titles] = await Promise.all([
    getTransfers({ titleId, status, team: params.team ?? "all", q }),
    getTransferCounts(),
    Promise.resolve(getTitles()),
  ]);

  if (!transfersAvailable()) {
    return (
      <>
        <PageHeader
          label="Transfers"
          title={
            <>
              The feed is
              <br />
              offline.
            </>
          }
          description="No verified free transfer source is configured on this deployment, so this desk publishes nothing: no placeholder moves, no inferred switches and no roster snapshots presented as signings."
          meta={[{ label: "Feed", value: "Offline" }]}
        />

        <div className="wrap py-12 md:py-16">
          <div className="max-w-xl border border-bone/15 bg-ink-2 p-6 md:p-8">
            <p className="text-[13px] leading-relaxed text-bone/70">
              Transfers feed currently offline — no verified free transfer data
              source active.
            </p>
            <p className="mt-3 text-[12px] leading-relaxed text-bone/45">
              Set <code className="text-bone/60">TRANSFERS_FEED_URL</code> to a
              verified roster-change feed and this page fills itself, with the
              source kept on every row.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-bone/10 pt-5 text-[12px] text-bone/60">
              <Link href="/news" className="transition-colors hover:text-bone">
                News →
              </Link>
              <Link href="/matches" className="transition-colors hover:text-bone">
                Matches →
              </Link>
              <Link href="/teams" className="transition-colors hover:text-bone">
                Teams →
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader
        label="Transfers"
        title={
          <>
            Only the moves
            <br />
            we can verify.
          </>
        }
        description="Every row carries where it came from and how strong the claim is: announced by the organisation, agreed verbally but unsigned, reported by a named outlet, still circulating, or an unsigned player between teams. Nothing is quietly promoted between those."
        meta={[
          { label: "Confirmed", value: String(counts.confirmed) },
          { label: "Verbal", value: String(counts.verbal) },
          { label: "Reports", value: String(counts.report) },
          { label: "Rumours", value: String(counts.rumour) },
          { label: "Free agents", value: String(counts["free-agent"]) },
        ]}
      />

      <FilterBar
        basePath="/transfers"
        groups={[
          {
            key: "title",
            label: "Title",
            options: [
              { value: "all", label: "All titles" },
              ...titles.map((title) => ({ value: title.id, label: title.short })),
            ],
          },
          {
            key: "status",
            label: "Status",
            options: [
              { value: "all", label: "Every status" },
              { value: "confirmed", label: "Confirmed" },
              { value: "verbal", label: "Verbal agreement" },
              { value: "report", label: "Report" },
              { value: "rumour", label: "Rumour" },
              { value: "free-agent", label: "Free agent" },
            ],
          },
        ]}
        current={{ title: params.title, status: params.status, q: params.q }}
        searchPlaceholder="Search a player or team"
        resultLabel={
          moves.length > 0
            ? `${moves.length} ${moves.length === 1 ? "move" : "moves"} in this view`
            : "No verified moves in this view"
        }
      />

      <div className="wrap py-12 md:py-16">
        {moves.length > 0 ? (
          <TransferTracker moves={moves} />
        ) : (
          <div className="border border-bone/15 bg-ink-2 p-8 md:p-10">
            <h2 className="display-lg">The tracker is wired, the feed is not.</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-bone/55">
              Transfers appear here only from a verified roster-change source. None is
              connected on this deployment, so this desk publishes no placeholder moves,
              no inferred switches and no roster snapshots presented as signings.
            </p>
            <p className="mt-3 max-w-xl text-[12px] leading-relaxed text-bone/40">
              Connect one and the table fills itself: rows are filtered by title, status
              and team, and every entry keeps the source it was reported by.
            </p>
            <div className="mt-7">
              <TransferLegend />
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-bone/10 pt-5 text-[11px] text-bone/40">
              <Link
                href="/matches"
                className="border-b border-bone/25 pb-1 text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
              >
                Matches & tournaments →
              </Link>
              <Link href="/news?q=transfer" className="transition-colors hover:text-bone">
                Transfer coverage in the newsroom
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
