import type { NextConfig } from "next";

const basePath = process.env.PUBLIC_URL || "";

const nextConfig: NextConfig = {
  basePath: basePath || undefined,
  // next/image не добавляет basePath к строковым src — пробрасываем его в код (см. src/lib/asset.ts)
  env: { BASE_PATH: basePath },
};

export default nextConfig;
