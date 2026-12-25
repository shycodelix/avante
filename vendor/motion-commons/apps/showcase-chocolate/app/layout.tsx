import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Barlow, Playfair_Display, Space_Mono } from "next/font/google";
import "@motion-commons/motion/styles.css";
import "./globals.css";

const display = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-display",
  display: "swap",
});

const text = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
  alternates: { canonical: "https://ramezhany.github.io/motion-commons/showcase/chocolate/" },
  openGraph: {
    type: "website",
    siteName: "Motion Commons",
    url: "https://ramezhany.github.io/motion-commons/showcase/chocolate/",
    images: [{ url: "https://ramezhany.github.io/motion-commons/social-preview.png", width: 1200, height: 630, alt: "Motion Commons showcase" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@RamezHany",
    creator: "@RamezHany",
    images: ["https://ramezhany.github.io/motion-commons/social-preview.png"],
  },

  title: "CACAO / 70 — Single origin, nine days, twelve bars",
  description:
    "CACAO / 70 makes 70% single-origin chocolate from Huila, Colombia: nine days in the conche and twelve bars in every batch.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
