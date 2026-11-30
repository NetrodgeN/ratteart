import type { Metadata } from "next";
import Button from "@/components/Button/Button";
import Gallery from "@/components/Gallery/Gallery";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import PageLayout from "@/components/PageLayout/PageLayout";
import WallNote from "@/components/WallNote/WallNote";
import { getPortfolio } from "@/lib/content";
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
  const [portfolio, { work }] = await Promise.all([getPortfolio(), searchParams]);
  const workIndex = portfolio.findIndex((item) => item.id === work);
  return (
    <PageLayout>
      <Hero title="Портфолио">
        <p>
          Здесь собраны все работы, которые я нарисовала. Выбери своего героя или вдохновись для
          заказа!
        </p>
      </Hero>
      <section
        className="portfolio-page"
        aria-label="Работы">
        <Gallery
          items={portfolio}
          initialOpen={workIndex >= 0 ? workIndex : undefined}
        />
      </section>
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
        <p>Хочешь своего героя на чехле? Опиши идею — я нарисую.</p>
      </WallNote>
    </PageLayout>
  );
}
