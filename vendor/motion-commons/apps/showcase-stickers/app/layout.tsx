import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Baloo_2, IBM_Plex_Mono, Nunito_Sans } from "next/font/google";
import "@motion-commons/motion/styles.css";
import "./globals.css";

const display = Baloo_2({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const text = Nunito_Sans({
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
  alternates: { canonical: "https://ramezhany.github.io/motion-commons/showcase/stickers/" },
  openGraph: {
    type: "website",
    siteName: "Motion Commons",
    url: "https://ramezhany.github.io/motion-commons/showcase/stickers/",
    images: [{ url: "https://ramezhany.github.io/motion-commons/social-preview.png", width: 1200, height: 630, alt: "Motion Commons showcase" }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@RamezHany",
    creator: "@RamezHany",
    images: ["https://ramezhany.github.io/motion-commons/social-preview.png"],
  },

  title: "PACK OF TEN — Ten sheets. No repeats.",
  description:
    "Ten A6 sticker sheets per pack. Waterproof vinyl, matte laminate, drawn characters, screened and packed in Leeds.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
