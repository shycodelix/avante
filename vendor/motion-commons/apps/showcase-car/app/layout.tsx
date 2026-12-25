import type { Metadata } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, Sora, Syne } from "next/font/google";
import "@motion-commons/motion/styles.css";
import "./globals.css";

/* Drafting-board display + calm text — not Impact / Space Grotesk EV defaults. */
const display = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-syne",
  display: "swap",
});

const text = Sora({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sora",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ramezhany.github.io/motion-commons/"),
  alternates: { canonical: "https://ramezhany.github.io/motion-commons/showcase/car/" },
  openGraph: {
    type: "website",
    siteName: "Motion Commons",
    url: "https://ramezhany.github.io/motion-commons/showcase/car/",
    images: [{ url: "https://ramezhany.github.io/motion-commons/social-preview.png", width: 1200, height: 630, alt: "Motion Commons showcase" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@RamezHany",
    creator: "@RamezHany",
    images: ["https://ramezhany.github.io/motion-commons/social-preview.png"],
  },

  title: "VOLT / 01 — Silence has teeth",
  description:
    "VOLT / 01 is a dual-motor electric grand tourer: 480 hp, 620 km of range, 0–100 in 3.4 seconds, and 10–80% charging in 18 minutes.",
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
