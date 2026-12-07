import type { Metadata } from "next";
import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import Levels from "@/components/Levels/Levels";
import PriceExtras from "@/components/PriceExtras/PriceExtras";
import PriceFormula from "@/components/PriceFormula/PriceFormula";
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
      <Hero title="Прайс-лист">
        <p>
          Расписываю чехол вручную красками по твоей идее или эскизу. Эскиз могу нарисовать сама, а
          если у тебя есть готовый референс, этот шаг пропустим.
        </p>
      </Hero>
      {/* Из чего цена → эскиз и роспись на этикетках работ → чехол и доставка */}
      <PriceFormula />
      <Levels levels={levels} />
      <PriceExtras extras={extras} />
      <WallNote
        action={
          <Button
            color="ink"
            size="lg"
            href="/order"
            iconEnd={<Icon name="arrowRight" />}>
            Заказать роспись
          </Button>
        }>
        <p>Не знаешь, какой уровень твой? Пришли референс в&nbsp;заявке — я&nbsp;оценю сама.</p>
      </WallNote>
    </>
  );
}
