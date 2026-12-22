import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/motion-commons/showcase/outdoor",
  images: { unoptimized: true },
};

export default nextConfig;
