type RouteSkeletonKind =
  | "matches"
  | "leagues"
  | "tournaments"
  | "stats"
  | "status"
  | "teams"
  | "team"
  | "news"
  | "about"
  | "events";

interface RouteSkeletonProps {
  label: string;
  kind: RouteSkeletonKind;
}

function Block({ className = "" }: { className?: string }) {
  return <span className={`route-skeleton-block block ${className}`} />;
}

function HeaderSkeleton({ label }: { label: string }) {
  return (
    <header className="relative overflow-hidden border-b border-bone/10">
      <div className="grid-lines pointer-events-none absolute inset-0 opacity-40" />
      <div className="wrap relative pb-10 pt-10 md:pb-16 md:pt-16">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="flex items-center gap-2 text-[11px] text-bone/50">
            <span className="h-1.5 w-1.5 bg-cobalt" />
            {label}
          </p>
          <div className="flex gap-6">
            <Block className="h-3 w-16" />
            <Block className="h-3 w-20" />
            <Block className="h-3 w-14" />
          </div>
        </div>
        <Block className="mt-5 h-12 w-72 max-w-full" />
        <Block className="mt-5 h-4 w-full max-w-2xl" />
        <Block className="mt-2 h-4 w-2/3 max-w-xl" />
      </div>
    </header>
  );
}

function FilterSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="border-b border-bone/10 bg-ink/90">
      <div className="wrap py-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-3">
            {Array.from({ length: rows }, (_, row) => (
              <div key={row} className="flex items-start gap-3">
                <Block className="mt-1 h-3 w-[62px] shrink-0" />
                <div className="flex flex-wrap gap-1.5">
                  <Block className="h-7 w-20 border border-bone/10" />
                  <Block className="h-7 w-16 border border-bone/10" />
                  <Block className="h-7 w-24 border border-bone/10" />
                  <Block className="h-7 w-14 border border-bone/10" />
                </div>
              </div>
            ))}
          </div>
          <Block className="h-9 w-full lg:w-[320px]" />
        </div>
        <Block className="mt-3 h-3 w-44" />
      </div>
    </div>
  );
}

function SectionHeadingSkeleton({ live = false }: { live?: boolean }) {
  const border = live ? "border-live/30" : "border-bone/15";

  return (
    <div className={`mb-5 flex items-center justify-between gap-4 border-b ${border} pb-3`}>
      <Block className="h-6 w-40" />
      <Block className="h-3 w-20" />
    </div>
  );
}

function MatchCardSkeleton() {
  return (
    <div className="border border-bone/10 bg-ink-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Block className="h-3 w-24" />
          <Block className="mt-2 h-3 w-36 max-w-full" />
        </div>
        <Block className="h-5 w-16 border border-bone/10" />
      </div>
      <div className="mt-5 space-y-2.5">
        {[0, 1].map((row) => (
          <div key={row} className="flex items-center gap-2.5">
            <Block className="h-8 w-8 shrink-0" />
            <Block className="h-3 flex-1" />
            <Block className="h-6 w-6" />
          </div>
        ))}
      </div>
      <div className="mt-5 flex justify-between border-t border-bone/10 pt-3">
        <Block className="h-3 w-24" />
        <Block className="h-3 w-12" />
      </div>
    </div>
  );
}

function MatchGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, index) => <MatchCardSkeleton key={index} />)}
    </div>
  );
}

function MatchesSkeleton() {
  return (
    <>
      <FilterSkeleton />
      <div className="wrap py-12 md:py-16">
        <section className="mb-14">
          <SectionHeadingSkeleton live />
          <MatchGridSkeleton />
        </section>
        <section className="mb-14">
          <SectionHeadingSkeleton />
          <MatchGridSkeleton count={3} />
        </section>
        <section>
          <SectionHeadingSkeleton />
          <div className="space-y-4">
            {[0, 1, 2].map((row) => (
              <div key={row} className="grid gap-3 border-b border-bone/10 py-4 md:grid-cols-[92px_1fr_1fr_auto] md:items-center md:gap-6">
                <Block className="h-3 w-20" />
                <Block className="h-8 w-full" />
                <Block className="h-8 w-full" />
                <Block className="hidden h-3 w-28 md:block" />
              </div>
            ))}
          </div>
        </section>
        <div className="mt-14 grid gap-6 border-t border-bone/10 pt-6 md:grid-cols-[1fr_auto] md:items-center">
          <Block className="h-3 w-full max-w-xl" />
          <Block className="h-3 w-28" />
        </div>
      </div>
    </>
  );
}

function TournamentCardSkeleton() {
  return (
    <div className="border border-bone/10 bg-ink-2">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-bone/10 p-5">
        <div className="min-w-0 flex-1">
          <Block className="h-3 w-32" />
          <Block className="mt-3 h-6 w-72 max-w-full" />
          <Block className="mt-3 h-3 w-full max-w-lg" />
        </div>
        <div className="flex flex-col items-end gap-2">
          <Block className="h-5 w-16 border border-bone/10" />
          <Block className="h-3 w-24" />
        </div>
      </div>
      <div className="grid gap-5 p-5 md:grid-cols-[210px_1fr]">
        <div className="space-y-3">
          {[0, 1, 2, 3].map((row) => <Block key={row} className="h-3 w-full" />)}
        </div>
        <Block className="min-h-36 w-full border border-bone/10" />
      </div>
    </div>
  );
}

/**
 * `/leagues` prints PandaScore standings tables — a heading and source note
 * per tournament, then a rank/team/played/points table — not circuit cards, so
 * its fallback paints tables in that shape instead of reusing the tournaments
 * one and reflowing when the providers answer.
 */
function StandingsSkeleton() {
  return (
    <>
      <FilterSkeleton rows={1} />
      <div className="wrap space-y-12 py-12 md:py-16">
        {[0, 1].map((table) => (
          <section key={table}>
            <div className="mb-3 space-y-2 border-b border-bone/15 pb-3">
              <Block className="h-6 w-64 max-w-full" />
              <Block className="h-3 w-96 max-w-full" />
            </div>
            <TableSkeleton rows={6} columns={4} rank />
          </section>
        ))}
      </div>
    </>
  );
}

function TournamentsSkeleton() {
  return (
    <>
      <FilterSkeleton />
      <div className="wrap space-y-14 py-12 md:py-16">
        {[0, 1, 2].map((section) => (
          <section key={section}>
            <SectionHeadingSkeleton />
            <div className="space-y-4">
              {[0, 1].map((card) => <TournamentCardSkeleton key={card} />)}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

/**
 * A table in the shape of the one it stands in for.
 *
 * `columns` is the real table's visible columns, so a four-column record table
 * and a six-column player aggregate do not paint the same two blocks: the row
 * widths would jump when the data lands.
 */
function TableSkeleton({
  rows = 4,
  columns = 2,
  rank = false,
}: {
  rows?: number;
  columns?: number;
  /** A leading rank column, as the standings tables print. */
  rank?: boolean;
}) {
  const figures = Math.max(1, columns - (rank ? 2 : 1));

  return (
    <div className="space-y-3">
      <div className="flex justify-between gap-4 border-b border-bone/15 pb-2">
        <div className="flex items-center gap-3">
          {rank && <Block className="h-3 w-5" />}
          <Block className="h-3 w-24" />
        </div>
        <div className="flex gap-6">
          {Array.from({ length: figures }, (_, column) => (
            <Block key={column} className="h-3 w-10" />
          ))}
        </div>
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex items-center justify-between gap-4 border-b border-bone/10 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {rank && <Block className="h-3 w-5" />}
            <Block className="h-6 w-6 shrink-0" />
            <Block className="h-4 w-2/3 max-w-full" />
          </div>
          <div className="flex shrink-0 gap-6">
            {Array.from({ length: figures }, (_, column) => (
              <Block key={column} className="h-4 w-10" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * `/stats` prints three panels in this order: recent team records (one table per
 * title, inside its own circuit frame), the circuit frames themselves, then the
 * OpenDota panel with two tables. The skeleton follows that order, so the page
 * does not reorder under the reader when the providers answer.
 */
function StatsSkeleton() {
  return (
    <>
      <FilterSkeleton rows={1} />
      <div className="wrap space-y-10 py-12 md:py-16">
        <section className="border border-bone/15 bg-ink-2 p-5 md:p-7">
          <div className="mb-5 border-b border-bone/10 pb-4">
            <Block className="h-7 w-64 max-w-full" />
            <Block className="mt-3 h-3 w-80 max-w-full" />
          </div>
          <div className="space-y-8">
            {[0, 1].map((group) => (
              <div key={group} className="min-w-0">
                <Block className="h-3 w-40 max-w-full" />
                <div className="mb-3 mt-2 flex flex-wrap gap-1.5">
                  <Block className="h-5 w-16 border border-bone/10" />
                  <Block className="h-5 w-20 border border-bone/10" />
                </div>
                <TableSkeleton rows={4} columns={4} />
              </div>
            ))}
          </div>
        </section>

        <section className="border border-bone/15 bg-ink-2 p-5 md:p-7">
          <div className="mb-5 border-b border-bone/10 pb-4">
            <Block className="h-7 w-72 max-w-full" />
            <Block className="mt-3 h-3 w-full max-w-2xl" />
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {[0, 1].map((circuit) => (
              <div key={circuit} className="min-w-0">
                <Block className="h-3 w-48 max-w-full" />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Block className="h-5 w-16 border border-bone/10" />
                  <Block className="h-5 w-20 border border-bone/10" />
                  <Block className="h-5 w-14 border border-bone/10" />
                </div>
                <div className="mt-3 space-y-2">
                  <Block className="h-3 w-40 max-w-full" />
                  <Block className="h-3 w-full" />
                  <Block className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-bone/15 bg-ink-2 p-5 md:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-bone/10 pb-4">
            <div>
              <Block className="h-3 w-28" />
              <Block className="mt-2 h-7 w-64 max-w-full" />
            </div>
            <Block className="h-3 w-32" />
          </div>
          <div className="grid gap-8 lg:grid-cols-2">
            <TableSkeleton rows={5} columns={3} />
            <TableSkeleton rows={5} columns={3} />
          </div>
        </section>
      </div>
    </>
  );
}

/**
 * `/status` prints three sections — competition feeds, reader accounts, content
 * and scheduling — with a different number of rows in each, the callback URLs
 * panel under the accounts, and a closing note row. The skeleton counts the rows
 * the page counts so the list does not grow short or long when it renders.
 */
const STATUS_SECTIONS = [
  { rows: 5, callbacks: false },
  { rows: 4, callbacks: true },
  { rows: 4, callbacks: false },
] as const;

function StatusSkeleton() {
  return (
    <div className="wrap py-12 md:py-16">
      {STATUS_SECTIONS.map((section, index) => (
        <section key={index} className="mb-12">
          <Block className="h-9 w-64 max-w-full" />
          <Block className="mt-3 h-3 w-full max-w-2xl" />
          <div className="mt-6">
            {Array.from({ length: section.rows }, (_, row) => (
              <div key={row} className="grid gap-2 border-b border-bone/10 py-4 sm:grid-cols-12 sm:items-start sm:gap-4">
                <div className="space-y-1.5 sm:col-span-4">
                  <Block className="h-4 w-32 max-w-full" />
                  <Block className="h-3 w-24 max-w-full" />
                </div>
                <div className="sm:col-span-2">
                  <Block className="h-5 w-20 border border-bone/10" />
                </div>
                <div className="space-y-2 sm:col-span-6">
                  <Block className="h-3 w-full" />
                  <Block className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
          {section.callbacks && (
            <div className="mt-8 border border-bone/15 bg-ink-2 p-5">
              <Block className="h-3 w-40 max-w-full" />
              <Block className="mt-3 h-3 w-full max-w-2xl" />
              <Block className="mt-3 h-3 w-64 max-w-full" />
            </div>
          )}
        </section>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-bone/10 pt-5">
        <Block className="h-3 w-40" />
        <Block className="h-3 w-64 max-w-full" />
      </div>
    </div>
  );
}

function TeamDirectorySkeleton() {
  return (
    <div className="wrap py-12 md:py-16">
      <div className="border border-cobalt/30 bg-cobalt/[0.06] px-5 py-4">
        <Block className="h-3 w-32" />
        <Block className="mt-3 h-6 w-72 max-w-full" />
        <Block className="mt-2 h-3 w-80 max-w-full" />
      </div>
      {[0, 1, 2].map((section) => (
        <section key={section} className="mt-12">
          <div className="flex items-baseline justify-between gap-3 border-b border-bone/10 pb-3">
            <Block className="h-7 w-48" />
            <Block className="h-3 w-24" />
          </div>
          <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((team) => (
              <li key={team} className="flex items-center gap-2.5 border-b border-bone/10 py-3">
                <Block className="h-8 w-8 shrink-0" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Block className="h-3 w-40 max-w-full" />
                  <Block className="h-3 w-24" />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * `/teams/[slug]` prints an identity row, the roster cards, then the fixtures
 * and results grids; the skeleton follows that order so nothing reflows or
 * reshuffles when the profile lands.
 */
function TeamProfileSkeleton() {
  return (
    <div className="wrap py-12 md:py-16">
      <div className="flex items-center gap-3 border-b border-bone/10 pb-6">
        <Block className="h-12 w-12 shrink-0" />
        <div className="space-y-2">
          <Block className="h-4 w-48" />
          <Block className="h-3 w-32" />
        </div>
        <Block className="ml-auto h-8 w-28 border border-bone/10" />
      </div>
      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-3 border-b border-bone/10 pb-3">
          <Block className="h-7 w-40" />
          <Block className="h-3 w-24" />
        </div>
        <div className="card-grid-motion mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((player) => (
            <div key={player} className="flex gap-3 border border-bone/10 bg-ink-2 p-4">
              <Block className="h-14 w-14 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <Block className="h-4 w-24" />
                <Block className="h-3 w-32 max-w-full" />
                <Block className="h-3 w-16" />
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-12">
        <Block className="h-7 w-28" />
        <div className="card-grid-motion mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <MatchCardSkeleton />
          <MatchCardSkeleton />
          <MatchCardSkeleton />
        </div>
      </section>
      <section className="mt-12">
        <Block className="h-7 w-24" />
        <div className="card-grid-motion mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <MatchCardSkeleton />
          <MatchCardSkeleton />
        </div>
      </section>
    </div>
  );
}

function NewsSkeleton() {
  return (
    <>
      <FilterSkeleton />
      <div className="wrap py-12 md:py-16">
        <section className="mb-12">
          <div className="grid gap-8 border border-bone/10 bg-ink-2 p-5 md:grid-cols-[1.15fr_1fr] md:p-7">
            <Block className="min-h-64 w-full" />
            <div className="space-y-4">
              <Block className="h-3 w-24" />
              <Block className="h-10 w-full" />
              <Block className="h-10 w-4/5" />
              <Block className="h-4 w-full" />
              <Block className="h-4 w-3/4" />
              <Block className="mt-6 h-3 w-32" />
            </div>
          </div>
        </section>
        <section>
          <SectionHeadingSkeleton />
          <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((card) => (
              <div key={card} className="space-y-3 border-t border-bone/10 pt-4">
                <Block className="h-3 w-20" />
                <Block className="h-6 w-full" />
                <Block className="h-6 w-2/3" />
                <Block className="h-3 w-full" />
                <Block className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

function AboutSkeleton() {
  return (
    <div className="wrap space-y-14 py-12 md:py-16">
      <section className="grid gap-6 md:grid-cols-4">
        {[0, 1, 2, 3].map((pillar) => (
          <div key={pillar} className="border border-bone/10 bg-ink-2 p-5">
            <Block className="h-3 w-16" />
            <Block className="mt-4 h-6 w-40 max-w-full" />
            <Block className="mt-3 h-3 w-full" />
            <Block className="mt-2 h-3 w-2/3" />
          </div>
        ))}
      </section>
      {[0, 1].map((section) => (
        <section key={section}>
          <SectionHeadingSkeleton />
          <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((card) => (
              <div key={card} className="border border-bone/10 bg-ink-2 p-5">
                <Block className="h-40 w-full" />
                <Block className="mt-4 h-5 w-32" />
                <Block className="mt-3 h-3 w-full" />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function EventsSkeleton() {
  return (
    <>
      <FilterSkeleton />
      <div className="wrap space-y-12 py-12 md:py-16">
        {[0, 1].map((group) => (
          <section
            key={group}
            className="grid gap-4 border-t border-bone/15 pt-6 md:grid-cols-[150px_1fr] md:gap-8"
          >
            <Block className="h-7 w-36 md:sticky md:top-24 md:self-start" />
            <ul>
              {[0, 1, 2].map((row) => (
                <li
                  key={row}
                  className="grid gap-3 border-b border-bone/10 py-6 md:grid-cols-[92px_1fr_auto] md:items-start md:gap-6"
                >
                  <div className="space-y-2">
                    <Block className="h-8 w-14" />
                    <Block className="h-3 w-12" />
                  </div>
                  <div className="space-y-2">
                    <Block className="h-5 w-64 max-w-full" />
                    <Block className="h-3 w-56 max-w-full" />
                    <Block className="h-3 w-full max-w-xl" />
                  </div>
                  <Block className="h-5 w-20 border border-bone/10" />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

const CONTENT: Record<RouteSkeletonKind, (props: { label: string }) => React.ReactNode> = {
  matches: () => <MatchesSkeleton />,
  leagues: () => <StandingsSkeleton />,
  tournaments: () => <TournamentsSkeleton />,
  stats: () => <StatsSkeleton />,
  status: () => <StatusSkeleton />,
  teams: () => <TeamDirectorySkeleton />,
  team: () => <TeamProfileSkeleton />,
  news: () => <NewsSkeleton />,
  about: () => <AboutSkeleton />,
  events: () => <EventsSkeleton />,
};

export function RouteSkeleton({ label, kind }: RouteSkeletonProps) {
  const Content = CONTENT[kind];

  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">Loading {label}.</p>
      <div aria-hidden="true">
        <HeaderSkeleton label={label} />
        <Content label={label} />
      </div>
    </div>
  );
}
