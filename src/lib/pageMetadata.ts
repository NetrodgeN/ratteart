import type { Metadata } from "next";
import { connection } from "next/server";
import { asset } from "@/lib/asset";
import { getSnippet } from "@/lib/content";
import type { IndexablePage } from "@/lib/indexablePages";
import { SITE_NAME } from "@/lib/siteName";
import siteUrl from "@/lib/siteUrl";

/** Метаданные индексируемой страницы, для её generateMetadata: сниппет (getSnippet), canonical без
    параметров, карточка ссылки (Open Graph) и разрешение индексировать (по умолчанию сайт закрыт, layout.tsx). Ждёт запрос
    (connection), поэтому страница не строится при сборке, где нет ни SITE_URL, ни базы */
export default async function pageMetadata(path: IndexablePage): Promise<Metadata> {
  await connection();
  const snippet = await getSnippet(path);
  return {
    ...snippet,
    metadataBase: new URL(siteUrl()),
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: {
      ...snippet,
      type: "website",
      locale: "ru_RU",
      siteName: SITE_NAME,
      url: path,
      // Одна на все страницы. Telegram кеширует карточки: после замены картинки — @WebpageBot
      images: [
        { url: siteUrl(asset("/link-preview.jpg")), width: 1200, height: 630, alt: SITE_NAME },
      ],
    },
  };
}
