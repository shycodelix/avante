import type { Metadata } from "next";
import localFont from "next/font/local";

import "./globals.css";
import { CommandPaletteMount } from "@/components/command-palette-mount";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SmoothScrollMount } from "@/components/smooth-scroll-mount";
import { getAvailability } from "@/lib/availability";
import { getLiveMatches, getSocials } from "@/lib/content";
import { BRAND_CARD } from "@/lib/images";
import { organizationJsonLd } from "@/lib/breadcrumbs";
import { buildSearchIndex } from "@/lib/search-index";
import { SITE_URL } from "@/lib/site";

/*
 * Brand type, self-hosted from the identity kit (woff2, latin).
 *
 * IT Kroxen is the display face — its flat-sided caps are the same letterforms as
 * the wordmark — and Helvena carries UI and body copy. Only the weights the site
 * actually sets are shipped; `font-weight: 800` resolves to Black rather than
 * being synthesised, because `font-synthesis-weight` is off.
 */
const display = localFont({
  src: [
    { path: "../fonts/ITKroxen-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/ITKroxen-Bold.woff2", weight: "700", style: "normal" },
    { path: "../fonts/ITKroxen-Black.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-kroxen",
  display: "swap",
});

const sans = localFont({
  src: [
    { path: "../fonts/Helvena-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/Helvena-Medium.woff2", weight: "500", style: "normal" },
    { path: "../fonts/Helvena-Bold.woff2", weight: "700", style: "normal" },
    { path: "../fonts/Helvena-Black.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-helvena",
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
    images: [
      {
        url: BRAND_CARD.src,
        alt: BRAND_CARD.alt,
        width: BRAND_CARD.width,
        height: BRAND_CARD.height,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@avanteesports.gg",
    creator: "@avanteesports.gg",
    // Without this, X falls back to a bare text card: the Open Graph image is
    // not reused automatically once a page sets its own tags.
    images: [BRAND_CARD.src],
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
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-chrome focus:px-4 focus:py-2 focus:text-sm focus:text-white"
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
