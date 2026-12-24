import type { Metadata } from "next";
import { connection } from "next/server";
import type { IndexablePage } from "@/lib/indexablePages";
import siteUrl from "@/lib/siteUrl";

/** Метаданные индексируемой страницы, для её generateMetadata: canonical без параметров и разрешение
    индексировать (по умолчанию сайт закрыт, layout.tsx). Ждёт запрос (connection), поэтому страница
    не строится при сборке, где SITE_URL нет */
export default async function pageMetadata(
  path: IndexablePage,
  metadata: Metadata = {},
): Promise<Metadata> {
  await connection();
  return {
    ...metadata,
    metadataBase: new URL(siteUrl()),
    alternates: { canonical: path },
    robots: { index: true, follow: true },
  };
}
