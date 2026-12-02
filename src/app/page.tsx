import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ArticleCard } from "@/components/article-card";
import { CreatorCard } from "@/components/creator-card";
import { HubGrid } from "@/components/hub-grid";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";
import { StatusBadge } from "@/components/status-badge";
import { openGraphBase } from "@/lib/site";
import {
  getArticles,
  getCosplay,
  getCreators,
  getHubs,
  getLiveMatches,
  getTitles,
  getUpcomingEvents,
  getUpcomingMatches,
} from "@/lib/content";
import { formatDateRange, formatKickoff } from "@/lib/format";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: openGraphBase("/"),
};

// Competition strips and hub counts come from live providers, and the board is
// empty during `next build`. Prerendering would ship a blank page that stays
// blank until its first revalidation, so these render per request; the provider
// layer is what caches, not the page.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    articles,
    liveMatches,
    upcomingMatches,
    events,
    hubs,
    cosplay,
    titles,
    creators,
  ] = await Promise.all([
    getArticles(),
    getLiveMatches(),
    getUpcomingMatches(3),
    getUpcomingEvents(3),
    getHubs(),
    getCosplay(),
    getTitles(),
    getCreators(),
  ]);

  const lead = articles.find((article) => article.featured) ?? articles[0];
  const latest = articles.filter((article) => article.id !== lead?.id).slice(0, 4);
  const slateMatches =
    liveMatches.length > 0
      ? [...liveMatches, ...upcomingMatches].slice(0, 3)
      : upcomingMatches.slice(0, 3);

  const cosplayFeature = cosplay[0];
  const cosplaySupports = cosplay.slice(1, 3);

  // The full featured roster, founder included: the homepage spotlights the
  // people making the content, and the org chart itself lives on `/about`.
  const featuredCreators = creators.slice(0, 5);

  return (
    <>
      {/* Title ticker */}
      <div className="marquee overflow-hidden border-b border-bone/10 bg-ink-2">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
              {titles.map((title) => (
                <span
                  key={`${copy}-${title.id}`}
                  className="flex items-center gap-6 whitespace-nowrap px-6 py-3 text-[11px] text-bone/40"
                >
                  {title.name}
                  <span className="h-1 w-1 rotate-45 bg-cobalt/70" aria-hidden />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── Newsroom ─────────────────────────────────────────────────────── */}
      <section className="wrap py-20 md:py-28">
        <SectionHeading
          eyebrow="The wire"
          title="Dispatches from the desk"
          description="Reported, confirmed, or clearly labelled as a rumour. The newsroom runs from Cebu, covering the Philippine scene and every title we follow."
          action={{ href: "/news", label: "All stories" }}
        />

        {lead && (
          <Reveal className="mt-12">
            <ArticleCard article={lead} variant="lead" />
          </Reveal>
        )}

        <Reveal stagger={0.06} className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {latest.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </Reveal>
      </section>

      {/* ── Featured creators ────────────────────────────────────────────── */}
      {featuredCreators.length > 0 && (
        <section className="wrap pb-20 md:pb-28">
          <SectionHeading
            eyebrow="Featured creators"
            title="The people who make the scene"
            description="Creators on the Avante roster — the channels, the focus and the work they publish between events."
            action={{ href: "/about", label: "The full roster" }}
          />

          <Reveal stagger={0.05} className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {featuredCreators.map((creator) => (
              <CreatorCard key={creator.handle} creator={creator} />
            ))}
          </Reveal>
        </section>
      )}

      {/* ── Hubs ─────────────────────────────────────────────────────────── */}
      <section className="border-y border-bone/10 bg-ink-2">
        <div className="wrap py-20 md:py-28">
          <SectionHeading
            eyebrow="The hub"
            title="Seven desks, one newsroom"
            description="Matches, tournaments and Dota 2 statistics appear here only when connected providers return data."
            action={{ href: "/matches", label: "Live now" }}
          />
          <div className="mt-12">
            <HubGrid hubs={hubs} />
          </div>
        </div>
      </section>

      {/* ── Cosplay ──────────────────────────────────────────────────────── */}
      <section className="paper bg-bone text-ink">
        <div className="wrap py-20 md:py-28">
          <SectionHeading
            tone="light"
            eyebrow="Cosplay desk"
            title="The scene is also made by hand"
            description="Twelve weeks of foam work, one studio light and a repair kit for the con floor. We document cosplay as production, not costume."
            action={{ href: "/cosplay", label: "Enter the gallery" }}
          />

          <div className="mt-12 grid gap-8 md:grid-cols-12">
            {cosplayFeature && (
              <figure className="md:col-span-7">
                <div className="relative aspect-[4/3] overflow-hidden bg-ink-3">
                  {cosplayFeature.image && (
                    <Image
                      src={cosplayFeature.image}
                      alt={cosplayFeature.imageAlt ?? ""}
                      fill
                      sizes="(min-width: 768px) 56vw, 100vw"
                      className="object-cover object-[50%_26%]"
                    />
                  )}
                </div>
                <figcaption className="mt-3 flex flex-wrap items-start justify-between gap-3 text-[11px] text-ink/55">
                  <span>
                    <strong className="font-medium text-ink">
                      {cosplayFeature.name}
                    </strong>{" "}
                    as {cosplayFeature.character} · photographed by{" "}
                    {cosplayFeature.photographer}
                  </span>
                  <span>{cosplayFeature.location}</span>
                </figcaption>
              </figure>
            )}

            <div className="md:col-span-5">
              {cosplayFeature?.quote && (
                <blockquote className="font-display text-[clamp(1.35rem,2.2vw,1.9rem)] leading-[1.12] tracking-[-0.03em] text-ink">
                  “{cosplayFeature.quote}”
                </blockquote>
              )}
              <p className="mt-4 text-[11px] text-ink/55">
                {cosplayFeature?.name}, builder
              </p>

              <div className="mt-10 grid grid-cols-2 gap-6 border-t border-ink/15 pt-5">
                {cosplaySupports.map((entry) => (
                  <div key={entry.id}>
                    <p className="font-display text-lg leading-tight tracking-[-0.02em]">
                      {entry.character}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-ink/55">
                      {entry.name} · {entry.franchise}
                    </p>
                  </div>
                ))}
              </div>

              <Link
                href="/cosplay"
                className="mt-8 inline-flex items-center gap-2 border-b border-ink/25 pb-1 text-[12px] text-ink/75 transition-colors hover:border-cobalt hover:text-ink"
              >
                See all {cosplay.length} features
                <span aria-hidden>→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Calendar ─────────────────────────────────────────────────────── */}
      <section className="wrap py-20 md:py-28">
        <SectionHeading
          eyebrow="Calendar"
          title="Where we will be next"
          description="LANs, online cups, studio nights and the one open-build evening a month. Avante events are marked; the rest are worth the trip."
          action={{ href: "/events", label: "Full calendar" }}
        />

        <div className="mt-10 border-t border-bone/15">
          {events.map((event) => (
            <Link
              key={event.id}
              href="/events"
              className="group grid gap-3 border-b border-bone/10 py-5 transition-colors hover:bg-bone/[0.02] md:grid-cols-[150px_1fr_auto] md:items-center md:gap-6"
            >
              <span className="text-[11px] text-bone/45 tnum">
                {formatDateRange(event.startDate, event.endDate)}
              </span>
              <span>
                <span className="block text-[15px] leading-snug text-bone transition-colors group-hover:text-bone">
                  {event.name}
                </span>
                <span className="mt-1 block text-[11px] text-bone/40">
                  {event.venue} · {event.city}, {event.country}
                </span>
              </span>
              <StatusBadge status={event.status} className="justify-self-start md:justify-self-end" />
            </Link>
          ))}
        </div>

        <p className="mt-6 text-[11px] text-bone/35">
          All times PHT. Broadcast links and brackets live on the matches desk.
        </p>
      </section>

      {/* Small print for the ticker's static timestamp */}
      <div className="border-t border-bone/10">
        <div className="wrap flex flex-wrap items-center justify-between gap-2 py-4 text-[10px] text-bone/25">
          <span>
            Next broadcast: {slateMatches[0] ? formatKickoff(slateMatches[0].startsAt) : "TBC"} PHT
          </span>
          <span>Scores and times come from connected provider feeds</span>
        </div>
      </div>
    </>
  );
}
