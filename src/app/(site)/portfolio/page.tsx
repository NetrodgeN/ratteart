import Hero from "@/components/Hero/Hero";
import LivePreviewRefresh from "@/components/LivePreviewRefresh/LivePreviewRefresh";
import PortfolioMosaic from "@/components/PortfolioMosaic/PortfolioMosaic";
import { getPortfolio, getPortfolioPages, isPreview } from "@/lib/content";
import pageMetadata from "@/lib/pageMetadata";
import "./portfolio.css";

export const generateMetadata = () =>
  pageMetadata("/portfolio", {
    title: "Портфолио · Кастомные чехлы",
    description:
      "Чехлы, которые я уже расписала вручную. Посмотри работы и выбери, что хочется себе.",
  });

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

/** ?work=<id> — открыть эту работу сразу (ссылка на конкретную работу).
    ?preview — превью из админки с черновиком (isPreview) */
export default async function PortfolioPage({ searchParams }: PageProps<"/portfolio">) {
  const preview = await isPreview(searchParams);
  const [pages, { work }] = await Promise.all([getPortfolioPages(preview), searchParams]);
  // Работа по ссылке открывается, даже если её нет в мозаике
  const openWork =
    typeof work === "string" ? (await getPortfolio()).find((item) => item.id === work) : undefined;
  return (
    <>
      {preview && <LivePreviewRefresh />}
      <Hero title="Портфолио">{pages.length === 0 && <p>Работы скоро появятся здесь.</p>}</Hero>
      {pages.length > 0 && (
        <section
          className="portfolio-page"
          aria-label="Работы">
          <PortfolioMosaic
            pages={pages}
            openWork={openWork}
          />
        </section>
      )}
    </>
  );
}
