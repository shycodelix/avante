import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Cormorant_Garamond,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
} from "next/font/google";
import "@motion-commons/motion/styles.css";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const text = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-text",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ramezhany.github.io/motion-commons/"),
  alternates: { canonical: "https://ramezhany.github.io/motion-commons/showcase/spirits/" },
  openGraph: {
    type: "website",
    siteName: "Motion Commons",
    url: "https://ramezhany.github.io/motion-commons/showcase/spirits/",
    images: [{ url: "https://ramezhany.github.io/motion-commons/social-preview.png", width: 1200, height: 630, alt: "Motion Commons showcase" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@RamezHany",
    creator: "@RamezHany",
    images: ["https://ramezhany.github.io/motion-commons/social-preview.png"],
  },

  title: "DISTIL / 03 — Distillery",
  description:
    "A distillery with 03 expressions, an 8-year cask, a 120L still and bottles at 46% ABV. No dilution, no filtration, no shortcuts.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${text.variable} ${mono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
