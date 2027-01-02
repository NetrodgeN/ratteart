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
  // Только production: в dev браузер запомнил бы, что localhost открывают по https. Сутки — на время запуска,
  // после недели стабильной работы — год (docs/deploy.md)
  headers: async () =>
    process.env.NODE_ENV === "production"
      ? [
          {
            source: "/:path*",
            headers: [{ key: "Strict-Transport-Security", value: "max-age=86400" }],
          },
        ]
      : [],
  // Всем отдавать метаданные сразу в <head>, а не досылать в <body> вслед за страницей: canonical оттуда
  // не читают, а в списке Next «ботов без JavaScript» нет, например, Telegram
  htmlLimitedBots: /.*/,
  turbopack: {
    root: path.resolve(dirname),
  },
};

const payloadConfig: NextConfig = withPayload(nextConfig, { devBundleServerPackages: false });

export default {
  ...payloadConfig,
  // Payload просит у браузера тему (светлая или тёмная) на всех страницах, а нужна она только админке.
  // Из-за Critical-CH Chrome при первом визите запрашивал каждую страницу сайта дважды
  headers: async () =>
    ((await payloadConfig.headers?.()) ?? []).map((rule) =>
      rule.headers.some(({ key }) => key === "Critical-CH")
        ? { ...rule, source: "/admin/:path*" }
        : rule,
    ),
} satisfies NextConfig;
