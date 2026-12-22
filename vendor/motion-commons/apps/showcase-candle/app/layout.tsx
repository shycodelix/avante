import type { Metadata } from "next";
import { DM_Sans, IBM_Plex_Mono, Libre_Baskerville } from "next/font/google";
import type { ReactNode } from "react";
import "@motion-commons/motion/styles.css";
import "./globals.css";

const display = Libre_Baskerville({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-libre",
  display: "swap",
});

const text = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm",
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
  alternates: { canonical: "https://ramezhany.github.io/motion-commons/showcase/candle/" },
  openGraph: {
    type: "website",
    siteName: "Motion Commons",
    url: "https://ramezhany.github.io/motion-commons/showcase/candle/",
    images: [{ url: "https://ramezhany.github.io/motion-commons/social-preview.png", width: 1200, height: 630, alt: "Motion Commons showcase" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@RamezHany",
    creator: "@RamezHany",
    images: ["https://ramezhany.github.io/motion-commons/social-preview.png"],
  },

  title: "WICK / 06 — Candle Studio",
  description:
    "Wick / 06 pours six soy blend scents by hand in small batches. Cotton wicks, a ten-day cure, and a measured 45-hour burn.",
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
