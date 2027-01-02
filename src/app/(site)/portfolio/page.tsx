import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import LivePreviewRefresh from "@/components/LivePreviewRefresh/LivePreviewRefresh";
import PortfolioMosaic from "@/components/PortfolioMosaic/PortfolioMosaic";
import { TELEGRAM_CHANNEL_URL } from "@/lib/contacts";
import { getPortfolio, getPortfolioBlocks, isPreview } from "@/lib/content";
import pageMetadata from "@/lib/pageMetadata";
import "./portfolio.css";

export const generateMetadata = () => pageMetadata("/portfolio");

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

/** ?work=<id> — открыть эту работу сразу (ссылка на конкретную работу).
    ?preview — превью из админки с черновиком (isPreview) */
export default async function PortfolioPage({ searchParams }: PageProps<"/portfolio">) {
  const preview = await isPreview(searchParams);
  const [blocks, { work }] = await Promise.all([getPortfolioBlocks(preview), searchParams]);
  // Работа по ссылке открывается, даже если её нет в мозаике
  const openWork =
    typeof work === "string" ? (await getPortfolio()).find((item) => item.id === work) : undefined;
  return (
    <>
      {preview && <LivePreviewRefresh />}
      <Hero title="Портфолио">{blocks.length === 0 && <p>Работы скоро появятся здесь.</p>}</Hero>
      {blocks.length > 0 && (
        <section
          className="portfolio-page"
          aria-label="Работы">
          <PortfolioMosaic
            blocks={blocks}
            openWork={openWork}
          />
        </section>
      )}
      <section className="portfolio-channel">
        <h2>Хочешь заглянуть за кулисы мастерской?</h2>
        <p>
          В Telegram я показываю, как расписываю чехлы, делюсь новыми работами и рассказываю
          о&nbsp;жизни шуршуна-рисовальщика :)
        </p>
        <Button
          size="lg"
          href={TELEGRAM_CHANNEL_URL}
          target="_blank">
          Открыть Telegram-канал
        </Button>
      </section>
    </>
  );
}
