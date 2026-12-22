import type { Metadata } from "next";
import { IBM_Plex_Mono, Manrope, Space_Grotesk } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import { CANONICAL_DEFINITION, HOME_CANONICAL, SITE, SHARE_IMAGE } from "@/lib/site";
import "@motion-commons/motion/styles.css";
import "./globals.css";

const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const text = Manrope({
  subsets: ["latin"],
  variable: "--font-text",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  // #630: one weight per family keeps font preloads at three or fewer.
  weight: "500",
  variable: "--font-mono",
  display: "swap",
});

// Absolute URLs include the Pages basePath; see lib/site.ts for the rule.
export const metadata: Metadata = {
  metadataBase: new URL(`${SITE}/`),
  title: {
    default: "Motion Commons — scroll-native motion primitives for Next.js",
    template: "%s | Motion Commons",
  },
  description: CANONICAL_DEFINITION,
  applicationName: "Motion Commons",
  alternates: { canonical: HOME_CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Motion Commons",
    locale: "en_US",
    title: "Motion Commons — scroll-native motion primitives for Next.js",
    description: CANONICAL_DEFINITION,
    url: HOME_CANONICAL,
    images: [{ url: SHARE_IMAGE, width: 1200, height: 630, alt: "Motion Commons — motion that earns attention" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@RamezHany",
    creator: "@RamezHany",
    title: "Motion Commons — scroll-native motion primitives for Next.js",
    description: CANONICAL_DEFINITION,
    images: [SHARE_IMAGE],
  },
  icons: {
    icon: [
      { url: `${SITE}/icon.svg`, type: "image/svg+xml" },
      { url: `${SITE}/icon-192.png`, sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: `${SITE}/apple-touch-icon.png`, sizes: "180x180", type: "image/png" }],
  },
  manifest: `${SITE}/manifest.webmanifest`,
  robots: { index: true, follow: true },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE}/#software`,
      name: "Motion Commons",
      description: CANONICAL_DEFINITION,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any modern web browser",
      softwareVersion: "0.1.2",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      license: "https://opensource.org/licenses/MIT",
      codeRepository: "https://github.com/RamezHany/motion-commons",
      downloadUrl: "https://github.com/RamezHany/motion-commons/releases/latest",
      url: HOME_CANONICAL,
      author: { "@id": "https://ramez-hany.com/#person" },
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": `${SITE}/#source`,
      name: "Motion Commons source",
      description: CANONICAL_DEFINITION,
      codeRepository: "https://github.com/RamezHany/motion-commons",
      programmingLanguage: ["TypeScript", "CSS"],
      license: "https://opensource.org/licenses/MIT",
      url: `${SITE}/docs/`,
      author: { "@id": "https://ramez-hany.com/#person" },
    },
    {
      "@type": "Person",
      "@id": "https://ramez-hany.com/#person",
      name: "Ramez Hany",
      url: "https://ramez-hany.com",
      sameAs: [
        "https://github.com/RamezHany",
        "https://www.linkedin.com/in/rramez-hany",
        "https://ramez-hany.com",
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${mono.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        {/* #615: reveal content must be readable when JavaScript is disabled. */}
        <noscript>
          <style>{`
            .hf-reveal[data-state="hidden"],
            .hf-reveal[data-state="hidden"] .hf-reveal__clip,
            .hf-text--inView[data-state="hidden"] .hf-text__unit,
            .hf-image[data-state="hidden"] .hf-image__clip,
            .hf-image[data-state="hidden"] .hf-image__inner {
              opacity: 1 !important;
              visibility: visible !important;
              transform: none !important;
              filter: none !important;
              clip-path: none !important;
            }
          `}</style>
        </noscript>
      </head>
      <body>
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <div className="site-footer__inner">
            <div className="site-footer__identity">
              <span className="site-footer__mark">Motion Commons / v0.1.2</span>
              <a href={HOME_CANONICAL} target="_blank" rel="noreferrer">
                BACK TO THE MOTION INDEX ↗
              </a>
            </div>
            <nav className="site-footer__links" aria-label="Credits and source">
              <a href="https://github.com/RamezHany/motion-commons" target="_blank" rel="noreferrer">GITHUB ↗</a>
              <a href="https://github.com/sponsors/RamezHany" target="_blank" rel="noreferrer">SPONSOR ↗</a>
              <a href="https://ramez-hany.com" target="_blank" rel="noreferrer">AUTHOR ↗</a>
              <a href="https://www.linkedin.com/in/rramez-hany" target="_blank" rel="noreferrer">LINKEDIN ↗</a>
              <a href="https://github.com/RamezHany/motion-commons#readme" target="_blank" rel="noreferrer" title="All code and vector art here are original; no third-party attribution is required.">
                ATTRIBUTION ↗
              </a>
            </nav>
            <p className="site-footer__note">
              Original code, copy and vector art. No borrowed images, icons or components — no third-party attribution required.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
