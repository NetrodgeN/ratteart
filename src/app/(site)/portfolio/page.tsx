import type { Metadata } from "next";
import Hero from "@/components/Hero/Hero";
import PortfolioMosaic from "@/components/PortfolioMosaic/PortfolioMosaic";
import { getPortfolio, getPortfolioPages } from "@/lib/content";
import "./portfolio.css";

export const metadata: Metadata = {
  title: "Портфолио · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

/** ?work=<id> — открыть эту работу сразу (ссылка на конкретную работу) */
export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ work?: string | string[] }>;
}) {
  const [pages, { work }] = await Promise.all([getPortfolioPages(), searchParams]);
  // Работа по ссылке открывается, даже если её нет в мозаике
  const openWork =
    typeof work === "string" ? (await getPortfolio()).find((item) => item.id === work) : undefined;
  return (
    <>
      <Hero title="Портфолио" />
      <section
        className="portfolio-page"
        aria-label="Работы">
        <PortfolioMosaic
          pages={pages}
          openWork={openWork}
        />
      </section>
    </>
  );
}
