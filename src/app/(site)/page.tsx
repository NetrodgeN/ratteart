import Link from "next/link";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import Mascot from "@/components/Mascot/Mascot";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import PortfolioViewerOpen from "@/components/PortfolioViewer/PortfolioViewerOpen";
import WorksMosaic from "@/components/WorksMosaic/WorksMosaic";
import { TELEGRAM_USERNAME } from "@/lib/contacts";
import { getPaintingPrices, getPortfolio, getReviews, getShowcase } from "@/lib/content";
import { formatPrice, lowestPrice } from "@/lib/formatPrice";
import { HOME_MOSAIC, numberCells } from "@/lib/mosaic";
import "./home.css";

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

/* Голос сайта: Соня говорит «я» и обращается на «ты». Заказ везде называется «Заказать роспись» */
export default async function Home() {
  const [portfolio, showcaseSlots, reviews, prices] = await Promise.all([
    getPortfolio(1),
    getShowcase(),
    getReviews(),
    getPaintingPrices(),
  ]);
  const showcase = numberCells(showcaseSlots);
  // Один просмотр на всю главную: работа из первого экрана, за ней мозаика (без повтора, если она есть и там)
  const works = [
    ...portfolio,
    ...showcase.items.filter((item) => !portfolio.some((hero) => hero.id === item.id)),
  ];
  const mosaicCells = showcase.cells.map(
    (cell) => cell && { ...cell, index: works.findIndex((work) => work.id === cell.item.id) },
  );
  const startPrice = lowestPrice(prices.map((level) => level.price));
  return (
    <>
      {/* Работы с главной открываются в просмотре здесь же, без перехода в портфолио */}
      <PortfolioViewer items={works}>
        <div className="home gl">
          <section
            className={portfolio.length > 0 ? "gl-hero" : "gl-hero gl-hero--solo"}
            aria-label="Распишу твой чехол">
            <div>
              <h1 className="gl-title">Распишу твой чехол</h1>
              <p className="gl-lead">
                Рисую красками вручную, это не печать. Каждый чехол — один такой.
              </p>
              <div className="gl-actions">
                <Button
                  color="ink"
                  size="lg"
                  href="/order"
                  iconEnd={<Icon name="arrowRight" />}>
                  Заказать роспись
                </Button>
                {startPrice !== null && (
                  <span className="gl-price">от {formatPrice(startPrice)}</span>
                )}
              </div>
              <p className="gl-alt">
                <Link
                  className="gl-link"
                  href="/constructor">
                  или собери макет в конструкторе
                </Link>
              </p>
            </div>
            {portfolio.length > 0 && (
              <PortfolioViewerOpen
                index={0}
                className="gl-piece portfolio-card"
                aria-label={`Открыть «${portfolio[0].title}»`}>
                <span className="gl-frame">
                  <span
                    className="gl-frame-inner"
                    style={{ aspectRatio: portfolio[0].ratio }}>
                    <PortfolioPhoto
                      item={portfolio[0]}
                      eager
                      sizes="(max-width: 900px) 100vw, 380px"
                    />
                  </span>
                </span>
                <span className="gl-label">
                  <b>{portfolio[0].title}</b>
                  <span>{portfolio[0].type}</span>
                  <span>Роспись вручную красками</span>
                </span>
              </PortfolioViewerOpen>
            )}
          </section>

          {showcase.items.length > 0 && (
            <section aria-label="Портфолио">
              <div className="gl-row">
                <h2 className="gl-h2">Портфолио</h2>
                <Link
                  className="gl-link"
                  href="/portfolio">
                  Все работы →
                </Link>
              </div>
              <WorksMosaic
                cells={mosaicCells}
                layouts={HOME_MOSAIC}
              />{" "}
            </section>
          )}

          <section aria-label="Как получить чехол">
            <div className="gl-row">
              <h2 className="gl-h2">Как получить чехол</h2>
              <Link
                className="gl-link"
                href="/faq">
                Вопросы и ответы →
              </Link>
            </div>
            <div className="gl-paths">
              <div className="gl-path">
                <h3>Своя идея</h3>
                <p>Опиши персонажа или сюжет, можно приложить до трёх картинок</p>
                {prices.length > 0 && (
                  <dl className="gl-pricelist">
                    {prices.map((level) => (
                      <div key={level.id}>
                        <dt>{level.title}</dt>
                        <dd>{formatPrice(level.price)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <Link
                  className="gl-small"
                  href="/prices#levels">
                  Что входит в уровни
                </Link>
                <Button
                  color="ink"
                  size="lg"
                  href="/order"
                  iconEnd={<Icon name="arrowRight" />}>
                  Заказать роспись
                </Button>
              </div>
              <div className="gl-path">
                <h3>Свой макет</h3>
                <p>Собери макет в конструкторе, а я нарисую его красками</p>
                <Button
                  color="line"
                  size="md"
                  href="/constructor"
                  iconEnd={<Icon name="arrowRight" />}>
                  Конструктор
                </Button>
              </div>
              <div className="gl-path">
                <h3>Готовый чехол</h3>
                <p>Уже расписанные чехлы, можно забрать сразу</p>
                <Button
                  color="line"
                  size="md"
                  href="/shop"
                  iconEnd={<Icon name="arrowRight" />}>
                  Лавка
                </Button>
              </div>
            </div>
          </section>

          <section aria-label="Как проходит роспись">
            <div className="gl-row">
              <h2 className="gl-h2">Как проходит роспись</h2>
            </div>
            <ol className="gl-timeline">
              {[
                ["Обсуждаем", "Оставляешь заявку на сайте, а детали обсуждаем в Telegram"],
                ["Эскиз", "По желанию рисую эскиз и согласую его с тобой"],
                ["Роспись", "Расписываю чехол красками вручную"],
                ["Отправка", "Упаковываю готовый чехол и отправляю тебе"],
              ].map(([title, text]) => (
                <li key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
            <p className="gl-note">Каждый этап согласуем с тобой в Telegram — без сюрпризов</p>
          </section>

          {reviews.length > 0 && (
            <section aria-label="Отзывы">
              <div className="gl-row">
                <h2 className="gl-h2">Отзывы</h2>
              </div>
              <div className="gl-quotes">
                {reviews.slice(0, 3).map((review) => (
                  <figure
                    key={review.id}
                    className="gl-quote">
                    <blockquote>{review.text}</blockquote>
                    <figcaption>{review.name}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}

          <section
            className="gl-end"
            aria-label="Заказать роспись">
            <figure className="gl-portrait">
              <span>
                <Mascot pose="painter" />
              </span>
              <figcaption>Соня, художница</figcaption>
            </figure>
            {/* Финал страницы ведёт к заказу; Telegram — тихая ссылка для тех, кто сначала хочет спросить */}
            <div>
              <h2>Расскажи, что нарисовать</h2>
              <p>
                Опиши идею и приложи картинки — я напишу тебе в Telegram, и мы обсудим детали до
                начала работы.
              </p>
              <div className="gl-actions">
                <Button
                  color="ink"
                  size="lg"
                  href="/order"
                  iconEnd={<Icon name="arrowRight" />}>
                  Заказать роспись
                </Button>
                {startPrice !== null && (
                  <span className="gl-price">от {formatPrice(startPrice)}</span>
                )}
              </div>
              <p className="gl-alt">
                Остались вопросы?{" "}
                <a
                  className="gl-link"
                  href={`https://t.me/${TELEGRAM_USERNAME}`}
                  target="_blank"
                  rel="noreferrer">
                  Напиши мне в Telegram
                </a>
              </p>
            </div>
          </section>
        </div>
      </PortfolioViewer>
    </>
  );
}
