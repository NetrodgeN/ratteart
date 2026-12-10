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

// Сравнение «Роспись, а не печать»: признак, ручная роспись, принт из магазина
const PAINT_VS_PRINT = [
  ["Уникальность", "Один экземпляр, нарисован для тебя", "Тираж — такой же у сотен людей"],
  ["Материал", "Акрил, кисть, видно мазки", "Плоская печать на плёнке"],
  ["Сюжет", "Любая идея, персонаж или питомец", "Только то, что есть в каталоге"],
  ["Защита", "Несколько слоёв защитного лака", "Зависит от производителя"],
  ["Правки", "Меняем эскиз до росписи бесплатно", "Как есть"],
  ["Общение", "Напрямую с художницей в Telegram", "Поддержка магазина"],
] as const;

/* Голос сайта: Соня говорит «я» и обращается на «ты». Заказ везде называется «Заказать роспись» */
export default async function Home() {
  const [portfolio, showcaseSlots, reviews, prices] = await Promise.all([
    getPortfolio(1),
    getShowcase(),
    getReviews(),
    getPaintingPrices(),
  ]);
  const showcase = numberCells(showcaseSlots);
  const startPrice = lowestPrice(prices.map((level) => level.price));
  return (
    <>
      {/* Работы с главной открываются в просмотре здесь же, без перехода в портфолио */}
      <PortfolioViewer items={portfolio}>
        <div className="home gl">
          <section
            className={portfolio.length > 0 ? "gl-hero full-bleed" : "gl-hero gl-hero--solo"}
            aria-label="Мастерская шуршуна-рисовальщика">
            <div className="gl-hero-copy">
              <h1 className="gl-title">Приветствую тебя в мастерской шуршуна-рисовальщика!</h1>
              <p className="gl-lead">
                Меня зовут Соня, я занимаюсь ручной росписью чехлов для телефонов. Давай создадим
                чехол твоей мечты вместе!
              </p>
              <div className="gl-actions">
                <Button
                  color="ink"
                  size="lg"
                  href="/order"
                  iconEnd={<Icon name="arrowRight" />}>
                  Заказать роспись
                </Button>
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
              <PortfolioViewer items={showcase.items}>
                <WorksMosaic
                  cells={showcase.cells}
                  layouts={HOME_MOSAIC}
                />
              </PortfolioViewer>
            </section>
          )}

          {/* Чем роспись отличается от принта: колонка росписи тёмная, принт приглушён */}
          <section aria-label="Роспись, а не печать">
            <div className="gl-row">
              <h2 className="gl-h2">Роспись, а не печать</h2>
            </div>
            <table className="gl-vs">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="visually-hidden">Признак</span>
                  </th>
                  <th
                    scope="col"
                    className="gl-vs-hand on-ink">
                    Ручная роспись
                    <span className="gl-vs-tag">Моя работа</span>
                  </th>
                  <th scope="col">Принт из магазина</th>
                </tr>
              </thead>
              <tbody>
                {PAINT_VS_PRINT.map(([feature, paint, print]) => (
                  <tr key={feature}>
                    <th scope="row">{feature}</th>
                    <td className="gl-vs-hand on-ink">
                      <span className="gl-vs-mark">
                        <Icon name="check" />
                        {paint}
                      </span>
                    </td>
                    <td>
                      <span className="gl-vs-print">Принт: </span>
                      {print}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section aria-label="Как получить чехол">
            <div className="gl-row">
              <h2 className="gl-h2">Как получить чехол</h2>
            </div>
            {/* Главный путь — эскиз под заказ: тёмная карточка с ценами уровней; два других — справа */}
            <div className="gl-ways">
              <div className="gl-way gl-way--main on-ink">
                <p className="gl-kicker">Главное</p>
                <h3>Начать с эскиза</h3>
                <p>Создам оригинальный эскиз специально для тебя и нарисую его на чехле</p>
                {prices.length > 0 && (
                  <dl className="gl-tiles">
                    {prices.map((level) => (
                      <div key={level.id}>
                        <dt>{level.title}</dt>
                        <dd>{formatPrice(level.price)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <div className="gl-actions">
                  <Button
                    color="ink"
                    size="lg"
                    href="/order"
                    iconEnd={<Icon name="arrowRight" />}>
                    Заказать эскиз
                  </Button>
                  <Link
                    className="gl-small"
                    href="/prices">
                    Что входит в уровни
                  </Link>
                </div>
              </div>
              <div className="gl-way">
                <h3>Своя картинка</h3>
                <p>Пришли готовое изображение — а я нарисую его на чехле</p>
                <Link
                  className="gl-go"
                  href="/constructor">
                  Конструктор <Icon name="arrowRight" />
                </Link>
              </div>
              <div className="gl-way">
                <h3>Готовый чехол</h3>
                <p>Уже расписанные чехлы, можно забрать сразу</p>
                <Link
                  className="gl-go"
                  href="/shop">
                  Готовые чехлы <Icon name="arrowRight" />
                </Link>
              </div>
            </div>
          </section>

          <section aria-label="Этапы работы над заказом">
            <div className="gl-row">
              <h2 className="gl-h2">Этапы работы над заказом</h2>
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
