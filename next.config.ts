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
  // Доступ к дев-серверу с телефона в домашней сети (по IP вида 192.168.x.x)
  // allowedDevOrigins: ["192.168.*.*"],
  experimental: {
    // Форма заказа отправляет картинки клиента из конструктора (они же помещаются в localStorage, т.е. до ~5 МБ)
    serverActions: { bodySizeLimit: "8mb" },
    // Своя страница 404: у сайта и админки разные корневые layout (src/app/global-not-found.tsx)
    globalNotFound: true,
  },
  turbopack: {
    root: path.resolve(dirname),
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
