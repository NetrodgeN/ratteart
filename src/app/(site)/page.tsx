import Link from "next/link";
import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import HeroPaints from "@/components/HeroPaints/HeroPaints";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import OrderSteps from "@/components/OrderSteps/OrderSteps";
import PageLayout from "@/components/PageLayout/PageLayout";
import Portfolio from "@/components/Portfolio/Portfolio";
import QuestMenu from "@/components/QuestMenu/QuestMenu";
import Reviews from "@/components/Reviews/Reviews";
import StickyOrder from "@/components/StickyOrder/StickyOrder";
import { TELEGRAM_USERNAME } from "@/lib/contacts";
import { getPaintingPrices, getPortfolio, getReviews } from "@/lib/content";
import { formatPrice, lowestPrice } from "@/lib/formatPrice";

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

/* Голос сайта: Соня говорит «я» и обращается на «ты». Заказ везде называется «Заказать роспись» */
export default async function Home() {
  const [portfolio, reviews, prices] = await Promise.all([
    getPortfolio(3),
    getReviews(),
    getPaintingPrices(),
  ]);
  const startPrice = lowestPrice(prices.map((level) => level.price));
  return (
    <PageLayout>
      <Hero
        title="Распишу твой чехол"
        // Работы — в портфолио сразу под шапкой, Соня — в баннере внизу; здесь пробник красок
        scene={<HeroPaints />}
        actions={
          <>
            <span className="hero-cta">
              <Button
                color="green"
                size="lg"
                href="/order"
                iconStart={<Icon name="brush" />}>
                Заказать роспись
              </Button>
              {startPrice !== null && (
                <span className="hero-price">от {formatPrice(startPrice)}</span>
              )}
            </span>
            <Link href="/constructor">или в конструкторе</Link>
          </>
        }>
        <p className="hero-lead">
          Рисую красками вручную, это не печать. Каждый чехол — один такой.
        </p>
      </Hero>
      <Portfolio items={portfolio} />
      {/* Сначала выбор пути, потом — как проходит роспись: шаги относятся не ко всем путям */}
      <QuestMenu prices={prices} />
      <OrderSteps />
      <Reviews reviews={reviews} />
      <MascotBanner
        mascot="laptop"
        action={
          <Button
            color="yellow"
            href={`https://t.me/${TELEGRAM_USERNAME}`}
            target="_blank"
            iconStart={<Icon name="send" />}>
            Написать в Telegram
          </Button>
        }>
        <p>
          Остались вопросы? Напиши мне — помогу выбрать сюжет и расскажу, как идёт работа над твоим
          чехлом.
        </p>
      </MascotBanner>
      <StickyOrder startPrice={startPrice} />
    </PageLayout>
  );
}
