import type { Metadata } from "next";
import Button from "@/components/Button/Button";
import Gallery from "@/components/Gallery/Gallery";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import PageLayout from "@/components/PageLayout/PageLayout";
import { getPortfolio } from "@/lib/content";
import "./portfolio.css";

export const metadata: Metadata = {
  title: "Портфолио · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

/** ?work=<id> — открыть эту работу сразу (клик по превью на главной) */
export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ work?: string | string[] }>;
}) {
  const [portfolio, { work }] = await Promise.all([getPortfolio(), searchParams]);
  const workIndex = portfolio.findIndex((item) => item.id === work);
  return (
    <PageLayout>
      <Hero
        title="Портфолио"
        mascot="love"
        bubble="Каждая работа — это маленькая история!">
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
      <MascotBanner
        mascot="rocket"
        inline
        action={
          <Button
            color="yellow"
            href="/order"
            iconEnd={<Icon name="arrowRight" />}>
            Заказать чехол
          </Button>
        }>
        <p>
          Наши работы — это не просто изображения, а уникальные истории, созданные специально для
          тебя!
        </p>
      </MascotBanner>
    </PageLayout>
  );
}
