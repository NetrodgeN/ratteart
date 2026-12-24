import type { MetadataRoute } from "next";
import siteUrl from "@/lib/siteUrl";

// Без этого Next построил бы файл при сборке, где SITE_URL нет
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // Картинки портфолио и витрины отдаёт API Payload
      allow: "/api/media/",
      disallow: ["/admin", "/api"],
    },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
