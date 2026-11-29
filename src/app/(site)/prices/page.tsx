import type { Metadata } from "next";
import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import Levels from "@/components/Levels/Levels";
import PageLayout from "@/components/PageLayout/PageLayout";
import PriceTable from "@/components/PriceTable/PriceTable";
import Services from "@/components/Services/Services";
import WallNote from "@/components/WallNote/WallNote";
import { getPrices } from "@/lib/content";

export const metadata: Metadata = {
  title: "Цены · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function PricesPage() {
  const { levels, rows } = await getPrices();
  return (
    <PageLayout>
      <Hero title="Прайс-лист">
        <p>Честные цены, понятные условия и полный контроль на каждом этапе!</p>
      </Hero>
      <Services />
      <Levels levels={levels} />
      <PriceTable
        levels={levels}
        rows={rows}
      />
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
        <p>Выбери уровень сложности — остальное обсудим в Telegram.</p>
      </WallNote>
    </PageLayout>
  );
}
