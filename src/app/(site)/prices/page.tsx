import type { Metadata } from "next";
import Hero from "@/components/Hero/Hero";
import Levels from "@/components/Levels/Levels";
import PriceExtras from "@/components/PriceExtras/PriceExtras";
import PriceFormula from "@/components/PriceFormula/PriceFormula";
import UnsureLevelOrderButton from "@/components/UnsureLevelOrderButton/UnsureLevelOrderButton";
import WallNote from "@/components/WallNote/WallNote";
import { getPrices } from "@/lib/content";
import { formatPrice, lowestPrice } from "@/lib/formatPrice";

export const metadata: Metadata = {
  title: "Цены · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function PricesPage() {
  const { levels, extras } = await getPrices();
  const startPrice = lowestPrice(levels.map((level) => level.paintingPrice));
  return (
    <>
      <Hero title="Прайс-лист">
        {/* Лид короткий: hero одной высоты на всех страницах. Эскиз — совместный новый рисунок,
            он платный; готовый референс переносится без доплаты (пояснение — под формулой) */}
        <p>
          Расписываю чехол вручную красками по&nbsp;твоему референсу или по&nbsp;эскизу, который
          придумаем вместе.
        </p>
        {/* Ответ на «сколько» на первом экране: на десктопе цены уровней ниже сгиба */}
        {startPrice !== null && (
          <p className="hero-price">
            <span>Роспись</span> <b>от&nbsp;{formatPrice(startPrice)}</b>
          </p>
        )}
      </Hero>
      {/* Эскиз и роспись на этикетках работ → чехол и доставка → итог: из чего складывается цена */}
      <Levels levels={levels} />
      <PriceExtras
        extras={extras}
        total={<PriceFormula />}
      />
      <WallNote action={<UnsureLevelOrderButton />}>
        <p>Не знаешь, какой уровень твой? Пришли референс в&nbsp;заявке — я&nbsp;оценю сама.</p>
      </WallNote>
    </>
  );
}
