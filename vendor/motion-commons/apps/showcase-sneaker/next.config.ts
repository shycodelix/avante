import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/motion-commons/showcase/sneaker",
  images: { unoptimized: true },
};

export default nextConfig;
