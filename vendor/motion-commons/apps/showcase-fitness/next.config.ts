import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/motion-commons/showcase/fitness",
  images: { unoptimized: true },
};

export default nextConfig;
