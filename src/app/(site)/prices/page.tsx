import type { Metadata } from "next";
import Hero from "@/components/Hero/Hero";
import Levels from "@/components/Levels/Levels";
import PriceExtras from "@/components/PriceExtras/PriceExtras";
import PriceFormula from "@/components/PriceFormula/PriceFormula";
import UnsureLevelOrderButton from "@/components/UnsureLevelOrderButton/UnsureLevelOrderButton";
import WallNote from "@/components/WallNote/WallNote";
import { getPrices } from "@/lib/content";

export const metadata: Metadata = {
  title: "Цены · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function PricesPage() {
  const { levels, extras } = await getPrices();
  return (
    <>
      {/* Только заголовок: цены видны сразу в ряду уровней и на карточках */}
      <Hero title="Прайс-лист" />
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
