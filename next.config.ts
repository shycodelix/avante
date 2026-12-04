import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    // A published pubmat never changes its URL, so the optimizer's transformed
    // copy can be cached for a year instead of an hour — otherwise a busy day
    // re-encodes the same 3 MB source over and over.
    minimumCacheTTL: 31_536_000,
  },
  poweredByHeader: false,
};

export default nextConfig;
