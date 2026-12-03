import type { Metadata } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";

import "./globals.css";
import { CommandPaletteMount } from "@/components/command-palette-mount";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SmoothScrollMount } from "@/components/smooth-scroll-mount";
import { getAvailability } from "@/lib/availability";
import { getLiveMatches, getSocials } from "@/lib/content";
import { organizationJsonLd } from "@/lib/breadcrumbs";
import { buildSearchIndex } from "@/lib/search-index";
import { SITE_URL } from "@/lib/site";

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

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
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
      "Built to move forward. For the love of the game. News, competition, partnerships and experiences from a Cebu-born esports media house.",
  },
  twitter: {
    card: "summary_large_image",
    site: "@avanteesports.gg",
    creator: "@avanteesports.gg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [liveMatches, socials, searchIndex, availability] = await Promise.all([
    getLiveMatches(),
    Promise.resolve(getSocials()),
    buildSearchIndex(),
    getAvailability(),
  ]);
  const liveCount = liveMatches.length;

  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <SmoothScrollMount />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd(SITE_URL, socials)).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-cobalt focus:px-4 focus:py-2 focus:text-sm focus:text-white"
        >
          Skip to content
        </a>
        <SiteHeader
          liveCount={liveCount}
          socials={socials}
          availability={availability}
          canSearch={searchIndex.length > 0}
        />
        <main id="main">{children}</main>
        <SiteFooter />
        {/* No index, no palette: a search field over an empty corpus is a lie. */}
        {searchIndex.length > 0 && <CommandPaletteMount index={searchIndex} />}
      </body>
    </html>
  );
}
