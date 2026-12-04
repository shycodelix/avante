import type { Metadata } from "next";
import Link from "next/link";

import { allowedValue, canonicalPath, openGraphBase, twitterBase } from "@/lib/site";
import { breadcrumbJsonLd, eventsJsonLd } from "@/lib/structured-data";
import { EVENT_WINDOWS, inEventWindow } from "@/lib/event-window";

import { EventList } from "@/components/event-list";
import { FilterBar } from "@/components/filter-bar";
import { PageHeader } from "@/components/page-header";
import { SEED_NOW, getEvents, getTitles } from "@/lib/content";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ format?: string; title?: string; when?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const canonical = canonicalPath("/events", {
    format: allowedValue(params.format, ["lan", "online", "hybrid"] as const),
    title: allowedValue(params.title, getTitles().map((title) => title.id)),
    when: allowedValue(params.when, EVENT_WINDOWS),
  });
  const card = {
    url: "/events/opengraph-image",
    alt: "Events calendar — Avante Esports",
  };

  return {
    title: "Events",
    description:
      "LANs, online cups, studio nights and build evenings: the Avante events calendar across every title we cover.",
    alternates: { canonical },
    openGraph: openGraphBase(canonical, "website", card),
    twitter: twitterBase(card),
  };
}

export const revalidate = 600;

interface EventsPageProps {
  searchParams: Promise<{ format?: string; title?: string; when?: string }>;
}

export default async function EventsPage({ searchParams }: EventsPageProps) {
  const params = await searchParams;
  // A hand-typed or stale URL falls back to the unfiltered view rather than
  // rendering an empty calendar that looks like a genuine empty result.
  const format = allowedValue(params.format, ["lan", "online", "hybrid"] as const) ?? "all";
  const titleId = allowedValue(params.title, getTitles().map((title) => title.id)) ?? "all";
  // A preset is measured from the desk's own reference instant, so the same link
  // shows the same window on every device until the calendar is fed live events.
  const when = allowedValue(params.when, EVENT_WINDOWS) ?? "all";

  const [calendar, titles] = await Promise.all([
    getEvents({ format, titleId }),
    Promise.resolve(getTitles()),
  ]);
  const events = calendar.filter((event) =>
    inEventWindow(event.endDate, SEED_NOW.toISOString(), when),
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Events", path: "/events" },
            ]),
          ).replace(/</g, "\\u003c"),
        }}
      />
      {events.length > 0 && (
        <script
          type="application/ld+json"
          // `<` is escaped so a name can never close the script early.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(eventsJsonLd(events)).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <PageHeader
        label="Events"
        title={
          <>
            Where the scene
            <br />
            gets in a room.
          </>
        }
        description="Arena weekends, online cups and the watch parties we host across the Philippines. Dates are local to the venue; everything else is on the matches desk."
        meta={[
          { label: "On the calendar", value: String(events.length) },
          { label: "Time zone", value: "PHT" },
        ]}
      />

      <FilterBar
        basePath="/events"
        groups={[
          {
            key: "format",
            label: "Format",
            options: [
              { value: "all", label: "Everything" },
              { value: "lan", label: "On site" },
              { value: "online", label: "Online" },
              { value: "hybrid", label: "Hybrid" },
            ],
          },
          {
            key: "title",
            label: "Title",
            options: [
              { value: "all", label: "All titles" },
              ...titles.map((title) => ({ value: title.id, label: title.short })),
            ],
          },
          {
            key: "when",
            label: "When",
            options: [
              { value: "all", label: "Every date" },
              { value: "month", label: "This month" },
              { value: "30d", label: "Next 30 days" },
            ],
          },
        ]}
        current={{ format: params.format, title: params.title, when: params.when }}
        searchPlaceholder="Search events"
        resultLabel={`${events.length} dates in view`}
      />

      <div className="wrap py-12 md:py-16">
        {/* The calendar has its own empty state; a filtered view gets one that
            names the window rather than repeating the generic notice. */}
        {events.length > 0 && <EventList events={events} />}

        {events.length === 0 && (
          <div className="border border-bone/15 bg-ink-2 p-8">
            <h2 className="display-lg">
              {when === "all" ? "No date in this view." : "Nothing in this window."}
            </h2>
            <p className="mt-3 max-w-md text-sm text-bone/55">
              {when === "all"
                ? "No date matches this format and title yet. The whole calendar is still there."
                : "No Avante date falls inside this window. The whole calendar is one click away."}
            </p>
            <Link
              href="/events"
              className="mt-6 inline-flex border-b border-bone/25 pb-1 text-[12px] text-bone/70 transition-colors hover:border-cobalt hover:text-bone"
            >
              Every date on the calendar
            </Link>
          </div>
        )}

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-bone/10 pt-5 text-[11px] text-bone/35">
          <span>
            Press and creator accreditation opens four weeks before each arena
            event.
          </span>
          <a
            href="mailto:avanteesports@gmail.com"
            className="text-bone/60 underline decoration-bone/30 underline-offset-4 transition-colors hover:text-bone"
          >
            avanteesports@gmail.com
          </a>
        </div>
      </div>
    </>
  );
}
