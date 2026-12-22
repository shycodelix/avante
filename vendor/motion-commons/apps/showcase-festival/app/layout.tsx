import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Space_Grotesk, Space_Mono, Unbounded } from "next/font/google";
import "@motion-commons/motion/styles.css";
import "./globals.css";

/* Risograph poster system: condensed display, geometric text, measured mono. */
const display = Unbounded({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const text = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-text",
  display: "swap",
});

const mono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ramezhany.github.io/motion-commons/"),
  alternates: { canonical: "https://ramezhany.github.io/motion-commons/showcase/festival/" },
  openGraph: {
    type: "website",
    siteName: "Motion Commons",
    url: "https://ramezhany.github.io/motion-commons/showcase/festival/",
    images: [{ url: "https://ramezhany.github.io/motion-commons/social-preview.png", width: 1200, height: 630, alt: "Motion Commons showcase" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@RamezHany",
    creator: "@RamezHany",
    images: ["https://ramezhany.github.io/motion-commons/social-preview.png"],
  },

  title: "FREQUENCY 07 — 19 July 2026",
  description:
    "FREQUENCY 07: eighteen acts across three stages, 18:00 to 04:00, at Maasvlakte Pier 3 in Rotterdam. See the stage lineup and full set times.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${text.variable} ${mono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
