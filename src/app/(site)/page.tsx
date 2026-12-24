import Link from "next/link";
import Button, { type ButtonColor } from "@/components/Button/Button";
import FaqPreview from "@/components/FaqPreview/FaqPreview";
import HomeJsonLd from "@/components/HomeJsonLd/HomeJsonLd";
import Icon from "@/components/Icon/Icon";
import LivePreviewRefresh from "@/components/LivePreviewRefresh/LivePreviewRefresh";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import PortfolioViewerOpen from "@/components/PortfolioViewer/PortfolioViewerOpen";
import PricesBrief from "@/components/PricesBrief/PricesBrief";
import Reviews from "@/components/Reviews/Reviews";
import WorksMosaic from "@/components/WorksMosaic/WorksMosaic";
import { TELEGRAM_USERNAME } from "@/lib/contacts";
import { getFaq, getPortfolio, getPrices, getReviews, getShowcase, isPreview } from "@/lib/content";
import { HOME_MOSAIC, numberCells } from "@/lib/mosaic";
import pageMetadata from "@/lib/pageMetadata";
import "./home.css";

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export const generateMetadata = () => pageMetadata("/");

// Сравнение «Преимущества моей росписи»: признак, ручная роспись, принт из магазина.
// Короткие фразы: ячейки узкие, на телефоне строка становится карточкой
const PAINT_VS_PRINT = [
  [
    "Уникальность",
    "Каждая работа единственная и\u00a0неповторимая",
    "Массовый тираж, обычный аксессуар",
  ],
  [
    "Износостойкость",
    "Снаружи рисунок закрыт чехлом, изнутри — лаком: не стирается и не деформируется\u00a0годами",
    "Быстро покрывается сколами и царапинами",
  ],
  [
    "Долговечность",
    "Светостойкость красок — 50–100 лет: рисунок переживёт телефон",
    "Выцветает за несколько недель, на углах проступают белые проплешины",
  ],
  [
    "Яркость",
    "Сочный акрил под глянцем чехла — цвета яркие и насыщенные",
    "Тусклое покрытие, до такой яркости печати не дотянуть",
  ],
  [
    "Художественность",
    "Ручная работа придаёт вещи шарм: она притягивает взгляд и радует",
    "Ценность — только цена на маркетплейсе",
  ],
  ["Оригинальность", "Любая задумка, которая подвластна кисти", "Выбор из каталога"],
] as const;

/* Два пути росписи на заказ. Шаги обоих путей стоят строка в строку (subgrid в home.css) */
const WAYS = [
  {
    title: "«Хочу свою картинку на чехле»",
    steps: [["Примеряешь её в конструкторе"], ["Оставляешь заявку"], ["Рисую её вручную на чехле"]],
    action: "Открыть конструктор",
    href: "/constructor",
    color: "ink",
  },
  {
    title: "«Хочу что-то своё, но не знаю что»",
    steps: [
      ["Рассказываешь, что любишь"],
      ["Придумываю и рисую эскиз", "+ услуга"],
      ["Расписываю чехол по эскизу"],
    ],
    action: "Заказать роспись",
    href: "/order",
    color: "line",
  },
] as const satisfies readonly {
  title: string;
  steps: readonly (readonly [string, string?])[];
  action: string;
  href: string;
  color: ButtonColor;
}[];

/* Голос сайта: Соня говорит «я» и обращается на «ты». Заказ везде называется «Заказать роспись» */
export default async function Home({ searchParams }: PageProps<"/">) {
  // Превью из админки показывает черновик «Главной»; цены и остальное — опубликованные
  const preview = await isPreview(searchParams);
  const [portfolio, showcaseSlots, reviews, { levels }, faq] = await Promise.all([
    getPortfolio(1),
    getShowcase(preview),
    getReviews(),
    getPrices(),
    getFaq(),
  ]);
  const showcase = numberCells(showcaseSlots);
  return (
    <>
      {preview && <LivePreviewRefresh />}
      <HomeJsonLd />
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
                      priority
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
          <section aria-label="Преимущества моей росписи">
            <div className="gl-row">
              <h2 className="gl-h2">Преимущества моей росписи</h2>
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

          {/* Отзывы закрывают блок доверия (работы → чем роспись лучше печати → что говорят другие)
              до того, как человек выбирает путь */}
          {reviews.length > 0 && (
            <section aria-label="Отзывы">
              <Reviews reviews={reviews} />
            </section>
          )}

          <section aria-label="Как получить чехол">
            <div className="gl-row">
              <h2 className="gl-h2">Как получить чехол</h2>
            </div>
            {/* Роспись на заказ — два пути: своя картинка (сначала примерить в конструкторе)
                или только идея (эскиз — дополнительная услуга). Готовые чехлы — строкой ниже */}
            <div className="gl-ways">
              {WAYS.map((way) => (
                <div
                  className="gl-way"
                  key={way.title}>
                  <h3>{way.title}</h3>
                  <ol className="gl-way-steps">
                    {way.steps.map(([step, extra]) => (
                      <li key={step}>
                        {step}
                        {extra && <span className="gl-way-tag">{extra}</span>}
                      </li>
                    ))}
                  </ol>
                  <Button
                    color={way.color}
                    size="lg"
                    href={way.href}
                    iconEnd={<Icon name="arrowRight" />}>
                    {way.action}
                  </Button>
                </div>
              ))}
            </div>
            {/* Ссылка — кнопкой того же вида и размера, что у путей выше: тихую ссылку взгляд пропускал */}
            <div className="gl-ways-alt">
              <p>
                А ещё у меня есть готовые чехлы, которые я сделала для контента. Зайди сюда
                и&nbsp;посмотри, вдруг там есть чехол именно для тебя
              </p>
              <Button
                color="line"
                size="lg"
                href="/shop"
                iconEnd={<Icon name="arrowRight" />}>
                Готовые чехлы
              </Button>
            </div>
          </section>

          {levels.length > 0 && (
            <section aria-label="Цены">
              <div className="gl-row">
                <h2 className="gl-h2">Цены</h2>
              </div>
              <PricesBrief levels={levels} />
            </section>
          )}

          {/* Перед финалом — частые вопросы: снимают последние сомнения до разговора */}
          {faq.some((topic) => topic.questions.length > 0) && (
            <section aria-label="Вопросы">
              <div className="gl-row">
                <h2 className="gl-h2">Вопросы</h2>
              </div>
              <FaqPreview topics={faq} />
            </section>
          )}

          <section
            className="gl-end"
            aria-label="Написать мне">
            {/* Финал страницы ведёт в Telegram: обсудить детали и идею до заказа */}
            <div>
              <h2>Готов порадовать себя красивым и&nbsp;необычным подарком?</h2>
              <p>
                Напиши мне в Telegram&nbsp;— обсудим детали, помогу с идеей и отвечу на интересующие
                вопросы. Всегда на связи и&nbsp;готова к&nbsp;общению! :)
              </p>
              <div className="gl-actions">
                <Button
                  color="ink"
                  size="lg"
                  href={`https://t.me/${TELEGRAM_USERNAME}`}
                  target="_blank"
                  data-telegram-place="home"
                  iconStart={<Icon name="send" />}>
                  Написать в Telegram
                </Button>
              </div>
            </div>
          </section>
        </div>
      </PortfolioViewer>
    </>
  );
}
