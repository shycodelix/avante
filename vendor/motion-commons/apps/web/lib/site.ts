import type { Metadata } from "next";

// The Pages site is a static export under a basePath. Always use absolute URLs
// that already contain /motion-commons; new URL("/path", base) drops the prefix.
export const SITE = "https://ramezhany.github.io/motion-commons";
export const SHARE_IMAGE = `${SITE}/social-preview.png`;
export const HOME_CANONICAL = `${SITE}/`;

export const CANONICAL_DEFINITION =
  "Motion Commons is a set of scroll-native motion primitives for Next.js — hooks and components for reveals, scrubbing, pinning and frame-accurate media, built for developers who want cinematic brand-site motion without a runtime animation library.";

/** Shared OG/Twitter fields so og:url always matches each page's canonical. */
export function pageMetadata(
  title: string,
  description: string,
  canonical: string
): Metadata {
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: "Motion Commons",
      locale: "en_US",
      title,
      description,
      url: canonical,
      images: [
        {
          url: SHARE_IMAGE,
          width: 1200,
          height: 630,
          alt: "Motion Commons — motion that earns attention",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@RamezHany",
      creator: "@RamezHany",
      title,
      description,
      images: [SHARE_IMAGE],
    },
  };
}
