import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const basePath = process.env.PUBLIC_URL || "";

const nextConfig: NextConfig = {
  basePath: basePath || undefined,
  // next/image не добавляет basePath к строковым src — пробрасываем его в код (см. src/lib/asset.ts)
  env: { BASE_PATH: basePath },
  turbopack: {
    root: path.resolve(dirname),
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
