import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import path from "path";
import { fileURLToPath } from "url";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const basePath = process.env.PUBLIC_URL || "";

const nextConfig: NextConfig = {
  // Самодостаточный server.js для Docker-образа (Dockerfile)
  output: "standalone",
  basePath: basePath || undefined,
  // next/image не добавляет basePath к строковым src — пробрасываем его в код (см. src/lib/asset.ts)
  env: { BASE_PATH: basePath },
  // Доступ к дев-серверу с телефона в домашней сети (по IP вида 192.168.x.x)
  allowedDevOrigins: ["192.168.*.*"],
  experimental: {
    // Форма заказа отправляет картинку макета (помещается в localStorage, т.е. до ~3,7 МБ), PNG-превью (~2 МБ)
    // и до 3 референсов по 2 МБ
    serverActions: { bodySizeLimit: "12mb" },
    // Своя страница 404: у сайта и админки разные корневые layout (src/app/global-not-found.tsx)
    globalNotFound: true,
    // Автообновления Next.js агентом — только исправления безопасности
    agentUpgrade: "security",
  },
  turbopack: {
    root: path.resolve(dirname),
  },
};

export default withPayload(nextConfig, { devBundleServerPackages: false });
