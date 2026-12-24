import type { Metadata } from "next";
import { connection } from "next/server";
import { getSnippet } from "@/lib/content";
import type { IndexablePage } from "@/lib/indexablePages";
import siteUrl from "@/lib/siteUrl";

/** Метаданные индексируемой страницы, для её generateMetadata: сниппет (getSnippet), canonical без
    параметров и разрешение индексировать (по умолчанию сайт закрыт, layout.tsx). Ждёт запрос
    (connection), поэтому страница не строится при сборке, где нет ни SITE_URL, ни базы */
export default async function pageMetadata(path: IndexablePage): Promise<Metadata> {
  await connection();
  return {
    ...(await getSnippet(path)),
    metadataBase: new URL(siteUrl()),
    alternates: { canonical: path },
    robots: { index: true, follow: true },
  };
}
