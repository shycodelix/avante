import type { NextConfig } from "next";

const SECURITY_HEADERS = [
  { key: "x-content-type-options", value: "nosniff" },
  { key: "referrer-policy", value: "strict-origin-when-cross-origin" },
  { key: "x-frame-options", value: "SAMEORIGIN" },
  { key: "permissions-policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // Source images are content-addressed by filename; a month of edge cache is
    // safe and keeps the optimiser from re-encoding the same photo per request.
    minimumCacheTTL: 2_592_000,
  },
  poweredByHeader: false,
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
        headers: SECURITY_HEADERS,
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
