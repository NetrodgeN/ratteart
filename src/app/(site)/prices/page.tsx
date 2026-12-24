import Hero from "@/components/Hero/Hero";
import Levels from "@/components/Levels/Levels";
import LivePreviewRefresh from "@/components/LivePreviewRefresh/LivePreviewRefresh";
import PriceExtras from "@/components/PriceExtras/PriceExtras";
import PriceFormula from "@/components/PriceFormula/PriceFormula";
import UnsureLevelOrderButton from "@/components/UnsureLevelOrderButton/UnsureLevelOrderButton";
import WallNote from "@/components/WallNote/WallNote";
import { getPrices, isPreview } from "@/lib/content";
import pageMetadata from "@/lib/pageMetadata";

export const generateMetadata = () =>
  pageMetadata("/prices", {
    title: "Цены · Кастомные чехлы",
    description:
      "Сколько стоит роспись чехла: уровни сложности, из чего складывается цена и что можно добавить.",
  });

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function PricesPage({ searchParams }: PageProps<"/prices">) {
  const preview = await isPreview(searchParams);
  const { levels, extras } = await getPrices(preview);
  if (levels.length === 0) {
    return (
      <>
        {preview && <LivePreviewRefresh />}
        <Hero
          title="Прайс-лист"
          actions={<UnsureLevelOrderButton />}>
          <p>Цены пока не расписала. Оставь заявку — назову стоимость в&nbsp;Telegram.</p>
        </Hero>
      </>
    );
  }
  return (
    <>
      {preview && <LivePreviewRefresh />}
      {/* Только заголовок: цены видны сразу в ряду уровней и на карточках */}
      <Hero title="Прайс-лист" />
      {/* Эскиз и роспись на этикетках работ → чехол и доставка → итог: из чего складывается цена */}
      <Levels levels={levels} />
      <PriceExtras
        extras={extras}
        total={<PriceFormula />}
      />
      <WallNote action={<UnsureLevelOrderButton />}>
        {/* По предложению на строку: на широком экране две строки, а не три */}
        <p className="wall-note-line">Затрудняешься с&nbsp;определением уровня сложности?</p>
        <p className="wall-note-line">
          Пришли референс в&nbsp;заявке&nbsp;— я&nbsp;оценю и&nbsp;отвечу.
        </p>
      </WallNote>
    </>
  );
}
