import Link from "next/link";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import Mascot from "@/components/Mascot/Mascot";
import PageLayout from "@/components/PageLayout/PageLayout";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import PortfolioViewerOpen from "@/components/PortfolioViewer/PortfolioViewerOpen";
import { TELEGRAM_USERNAME } from "@/lib/contacts";
import { getPaintingPrices, getPortfolio, getReviews } from "@/lib/content";
import { formatPrice, lowestPrice } from "@/lib/formatPrice";
import "./home.css";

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
      {/* Работы с главной открываются в просмотре здесь же, без перехода в портфолио */}
      <PortfolioViewer items={portfolio}>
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

          {portfolio.length > 1 && (
            <section aria-label="Работы">
              <div className="gl-row">
                <h2 className="gl-h2">Работы</h2>
                <Link
                  className="gl-link"
                  href="/portfolio">
                  Все работы →
                </Link>
              </div>
              <div className="gl-hang">
                {portfolio.slice(1, 3).map((item, offset) => (
                  <PortfolioViewerOpen
                    key={item.id}
                    index={offset + 1}
                    className="gl-piece portfolio-card"
                    aria-label={`Открыть «${item.title}»`}>
                    <span className="gl-frame">
                      <span
                        className="gl-frame-inner"
                        style={{ aspectRatio: item.ratio }}>
                        <PortfolioPhoto
                          item={item}
                          sizes="(max-width: 900px) 100vw, 300px"
                        />
                      </span>
                    </span>
                    <span className="gl-label">
                      <b>{item.title}</b>
                      <span>{item.type}</span>
                    </span>
                  </PortfolioViewerOpen>
                ))}
              </div>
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
                  href="/prices">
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
            aria-label="Остались вопросы">
            <figure className="gl-portrait">
              <span>
                <Mascot pose="painter" />
              </span>
              <figcaption>Соня, художница</figcaption>
            </figure>
            <div>
              <h2>Остались вопросы?</h2>
              <p>Напиши мне — помогу выбрать сюжет и расскажу, как идёт работа над твоим чехлом.</p>
              <Button
                color="ink"
                size="lg"
                href={`https://t.me/${TELEGRAM_USERNAME}`}
                target="_blank"
                iconStart={<Icon name="send" />}>
                Написать в Telegram
              </Button>
            </div>
          </section>
        </div>
      </PortfolioViewer>
    </PageLayout>
  );
}
