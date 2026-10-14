import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: process.env.PUBLIC_URL || undefined,
};

export default nextConfig;
