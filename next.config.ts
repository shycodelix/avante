import type { NextConfig } from "next";

const SECURITY_HEADERS = [
  { key: "x-content-type-options", value: "nosniff" },
  { key: "referrer-policy", value: "strict-origin-when-cross-origin" },
  { key: "x-frame-options", value: "SAMEORIGIN" },
  { key: "permissions-policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "cross-origin-opener-policy", value: "same-origin" },
];

/**
 * Report-only CSP.
 *
 * `Next` emits inline bootstrap scripts, so a nonce-based policy is the only
 * enforceable one and that needs request-time HTML rewriting. Until then this
 * policy is reported, not enforced: violations show up in the console and in
 * reporting endpoints while nothing is blocked, which is how a filter set is
 * tuned before it can take a site down.
 */
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  // Flags are served from flagcdn and player portraits from the source CDNs
  // (VLR uses owcdn.net). Both are third-party images, not scripts.
  "img-src 'self' data: blob: https://flagcdn.com https://owcdn.net https://www.vlr.gg",
  "font-src 'self' data:",
  "connect-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Source images are content-addressed by filename; a month of edge cache is
    // safe and keeps the optimiser from re-encoding the same photo per request.
    minimumCacheTTL: 2_592_000,
  },
  poweredByHeader: false,
  // Open Graph routes read the brand kit (lockup, ink-flow visual, licensed
  // typefaces) from disk, so those files must ship inside the function bundle.
  outputFileTracingIncludes: {
    "/**": [
      "./public/images/avante-lockup.png",
      "./public/images/ink-flow.jpg",
      "./src/fonts/og/*.ttf",
    ],
  },
  experimental: {
    // The client router keeps a visited RSC payload for 30s (dynamic) / 5min
    // (static). Hub filters are links, so going back to a filtered view is a
    // cache hit instead of a round trip, while content still refreshes quickly.
    staleTimes: { dynamic: 30, static: 300 },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          ...SECURITY_HEADERS,
          { key: "content-security-policy-report-only", value: CSP_REPORT_ONLY },
        ],
      },
      {
        source: "/images/:path*",
        headers: [
          { key: "cache-control", value: "public, max-age=2592000, immutable" },
        ],
      },
      {
        source: "/news/feed.xml",
        headers: [
          { key: "cache-control", value: "public, s-maxage=600, stale-while-revalidate=1800" },
        ],
      },
    ];
  },
};

export default nextConfig;
