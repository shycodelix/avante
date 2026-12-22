import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/motion-commons",
  // One canonical docs URL: serve /docs/ (and keep /docs working via redirect).
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
