import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/motion-commons/showcase/eyewear",
  images: { unoptimized: true },
};

export default nextConfig;
