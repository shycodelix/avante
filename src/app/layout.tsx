import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";

import "./globals.css";
import { LiveTicker, LiveTickerFallback } from "@/components/live-ticker";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SmoothScroll } from "@/components/smooth-scroll";
import { TitleFilterBar, TitleFilterBarFallback } from "@/components/title-filter-bar";
import { getLiveBoard, getSocials, transfersAvailable } from "@/lib/content";
import { requestOrigin } from "@/lib/site";
import { organisationJsonLd } from "@/lib/structured-data";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const sans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const head = await headers();

  return {
    // Resolved per request, so the card a shared link points at is served by
    // the host the link was opened on. With the published domain hard-coded,
    // every unfurl of a preview link fetched its image from a host that does
    // not resolve yet, which renders as a blank box. Setting
    // NEXT_PUBLIC_SITE_URL pins it back to one origin.
    metadataBase: new URL(requestOrigin(head)),
    title: {
    default: "Avante Esports — Built to move forward",
    template: "%s · Avante Esports",
  },
  description:
    "Cebu-born esports media house. A newsroom, creative studio, talent agency and event platform for Philippine esports — competition, coverage and culture across every title.",
  keywords: [
    "Avante Esports",
    "Philippine esports",
    "Cebu esports",
    "esports media",
    "grassroots tournaments",
    "creator agency",
    "cosplay",
    "watch parties",
  ],
  authors: [{ name: "Avante Esports" }],
  creator: "@avanteesports.gg",
  openGraph: {
    type: "website",
    siteName: "Avante Esports",
    locale: "en_PH",
    title: "Avante Esports — Built to move forward",
    description:
      "Cebu-born esports media house: a newsroom, a creative studio, a talent agency and an event platform, all under one mark.",
  },
  twitter: {
    card: "summary_large_image",
    site: "@avanteesports.gg",
    creator: "@avanteesports.gg",
  },
  };
}
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // One read for the whole shell: the ticker and the header's live counter are
  // the same cached board, so they can never disagree about what is on air.
  const board = await getLiveBoard();
  const socials = getSocials();

  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organisationJsonLd()).replace(/</g, "\\u003c"),
          }}
        />
        <SmoothScroll />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-cobalt focus:px-4 focus:py-2 focus:text-sm focus:text-ink"
        >
          Skip to content
        </a>
        <SiteHeader
          liveCount={board.live.length}
          socials={socials}
          transfers={transfersAvailable()}
        />
        <Suspense fallback={<LiveTickerFallback />}>
          <LiveTicker board={board} />
        </Suspense>
        {/* `useSearchParams` needs a boundary above it; the fallback is the same
            fixed-height strip, so the bar settles instead of shifting. */}
        <Suspense fallback={<TitleFilterBarFallback />}>
          <TitleFilterBar />
        </Suspense>
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
