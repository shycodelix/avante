import type { Metadata } from "next";

import { allowedValue, canonicalPath, openGraphBase } from "@/lib/site";

import { EmptyState } from "@/components/empty-state";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { TeamBadge } from "@/components/team-badge";
import {
  getRosterSnapshots,
  getTeamOrFallback,
  getTitles,
  getTransferCounts,
  getTransfers,
} from "@/lib/content";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import type { TitleId, TransferStatus } from "@/lib/types";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ title?: string; status?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const canonical = canonicalPath("/transfers", {
    title: allowedValue(params.title, getTitles().map((title) => title.id)),
    status: allowedValue(params.status, ["confirmed", "report", "rumour"] as const),
  });

  return {
    title: "Transfers & signings",
    description:
      "Confirmed signings, reported agreements and rumours across League of Legends, VALORANT, CS2 and Rocket League — labelled by status.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical),
  };
}

export const revalidate = 120;

interface TransfersPageProps {
  searchParams: Promise<{ title?: string; status?: string }>;
}

const STATUS_NOTE: Record<TransferStatus, string> = {
  confirmed: "Announced by a club or the player.",
  report: "Two independent sources, not yet signed off.",
  rumour: "Unverified talk. Treat it as talk.",
};

export default async function TransfersPage({ searchParams }: TransfersPageProps) {
  const params = await searchParams;
  const titleId = (params.title ?? "all") as TitleId | "all";
  const status = (params.status ?? "all") as TransferStatus | "all";

  const [moves, titles, snapshots, counts] = await Promise.all([
    getTransfers({ titleId, status }),
    Promise.resolve(getTitles()),
    getRosterSnapshots(),
    getTransferCounts(),
  ]);

  // No confirmed moves and no planned lineup means there is no transfer desk to
  // show. Seeded rows used to fill this page; now it states the gap.
  if (moves.length === 0 && snapshots.length === 0) {
    return (
      <div className="wrap py-16 md:py-24">
        <PageHeader
          label="Transfers"
          title={
            <>
              Who is moving,
              <br />
              and how sure we are.
            </>
          }
          description="A roster wire that labels its own certainty. Confirmed means a club said it. A report means two sources. A rumour stays a rumour until it is signed."
        />
        <EmptyState
          className="mt-12"
          title="No verified transfer activity to report"
          description="Nothing has been confirmed, reported by two sources, or attributed to a named reporter. This desk does not publish invented signings to look busy."
          links={[
            { href: "/teams", label: "Live rosters" },
            { href: "/", label: "Back to the studio" },
          ]}
        />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        label="Transfers"
        title={
          <>
            Who is moving,
            <br />
            and how sure we are.
          </>
        }
        description="A roster wire that labels its own certainty. Confirmed means a club said it. A report means two sources. A rumour stays a rumour until it is signed."
        meta={[
          { label: "Confirmed", value: String(counts.confirmed) },
          { label: "Reports", value: String(counts.report) },
          { label: "Rumours", value: String(counts.rumour) },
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
              { value: "all", label: "Everything" },
              { value: "confirmed", label: "Confirmed" },
              { value: "report", label: "Report" },
              { value: "rumour", label: "Rumour" },
            ],
          },
        ]}
        current={{ title: params.title, status: params.status }}
        searchPlaceholder="Search the wire"
        resultLabel={`${moves.length} moves in this view`}
      />

      <div className="wrap py-12 md:py-16">
        <div className="grid gap-3 border border-bone/10 bg-ink-2 p-4 sm:grid-cols-3">
          {(Object.keys(STATUS_NOTE) as TransferStatus[]).map((key) => (
            <div key={key} className="flex items-start gap-3">
              <StatusBadge status={key} />
              <p className="text-[11px] leading-relaxed text-bone/61">
                {STATUS_NOTE[key]}
              </p>
            </div>
          ))}
        </div>

        <section className="mt-12">
          <div className="mb-3 flex items-baseline justify-between gap-4 border-b border-bone/15 pb-3">
            <h2 className="font-display text-xl tracking-[-0.02em]">The wire</h2>
            <span className="text-[10px] text-bone/57">
              Newest first · {moves.length} entries
            </span>
          </div>

          {moves.length === 0 ? (
            <p className="py-10 text-sm text-bone/61">
              No moves match this filter. Clear it to see the whole wire.
            </p>
          ) : (
            <ul>
              {moves.map((move) => {
                return (
                  <li
                    key={move.id}
                    className="grid gap-3 border-b border-bone/10 py-5 md:grid-cols-[92px_1fr_auto] md:items-start md:gap-6"
                  >
                    <time
                      dateTime={move.date}
                      className="text-[11px] text-bone/59 tnum"
                    >
                      {formatDate(move.date)}
                    </time>

                    <div>
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="font-display text-xl leading-none tracking-[-0.03em] text-bone">
                          {move.playerHandle}
                        </span>
                        <span className="text-[10px] text-bone/59">{move.role}</span>
                        <span className="flex flex-wrap items-center gap-2 text-[12px] text-bone/69">
                          <span>{move.fromTeam}</span>
                          <span className="text-chrome-text" aria-hidden>
                            →
                          </span>
                          <span className="text-bone">{move.toTeam}</span>
                        </span>
                      </div>

                      <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-bone/61">
                        {move.note}
                      </p>

                      <p className="mt-2 text-[10px] text-bone/55">
                        {move.league} · {move.playerName} · reported by{" "}
                        {move.reportedBy}
                        {move.contractUntil && ` · contract to ${move.contractUntil}`}
                      </p>
                    </div>

                    <div className="md:justify-self-end">
                      <StatusBadge status={move.status} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {snapshots.length > 0 && (
        <section className="mt-16">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-4 border-b border-bone/15 pb-3">
            <h2 className="font-display text-xl tracking-[-0.02em]">
              Roster snapshots
            </h2>
            <span className="text-[10px] text-bone/57">
              Planned lineups
            </span>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {snapshots.map((snapshot) => {
              const team = getTeamOrFallback(snapshot.teamId);
              return (
                <article
                  key={snapshot.teamId}
                  className="border border-bone/10 bg-ink-2 p-5"
                >
                  <header className="flex items-center justify-between gap-3 border-b border-bone/10 pb-4">
                    <span className="flex items-center gap-3">
                      <TeamBadge team={team} size="lg" />
                      <span>
                        <span className="block font-display text-lg leading-tight tracking-[-0.02em]">
                          {team.name}
                        </span>
                        <span className="text-[10px] text-bone/57">
                          {snapshot.league}
                        </span>
                      </span>
                    </span>
                    <span className="text-[10px] text-bone/55">
                      {snapshot.lineup.length} listed
                    </span>
                  </header>

                  <ul className="mt-3">
                    {snapshot.lineup.map((member) => (
                      <li
                        key={`${snapshot.teamId}-${member.handle}`}
                        className="flex items-center justify-between gap-3 border-b border-bone/5 py-2 last:border-b-0"
                      >
                        <span className="flex items-baseline gap-2">
                          <span
                            className={cn(
                              "text-[13px]",
                              member.status === "new"
                                ? "text-chrome-text"
                                : "text-bone/81",
                            )}
                          >
                            {member.handle}
                          </span>
                          <span className="text-[10px] text-bone/57">
                            {member.role}
                          </span>
                        </span>
                        <span className="text-[9px] text-bone/55">
                          {member.status === "new"
                            ? "Incoming"
                            : member.status === "coach"
                              ? "Staff"
                              : "Staying"}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-4 grid gap-2 border-t border-bone/10 pt-3 text-[10px]">
                    <div className="flex gap-2">
                      <dt className="w-16 shrink-0 text-bone/55">In</dt>
                      <dd className="text-bone/69">
                        {snapshot.incoming.join(", ") || "—"}
                      </dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-16 shrink-0 text-bone/55">Out</dt>
                      <dd className="text-bone/69">
                        {snapshot.outgoing.join(", ") || "—"}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        </section>
        )}
      </div>
    </>
  );
}
