import type { MetadataRoute } from "next";
import { INDEXABLE_PAGES } from "@/lib/indexablePages";
import siteUrl from "@/lib/siteUrl";

// Без этого Next построил бы файл при сборке, где SITE_URL нет
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE_PAGES.map((path) => ({ url: siteUrl(path) }));
}
