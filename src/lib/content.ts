import config from "@payload-config";
import { headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { getPayload } from "payload";
import type { IconName } from "@/components/Icon/Icon";
import { HOME_MOSAIC, type MosaicLayout, PORTFOLIO_MOSAIC, mosaicSlots } from "@/lib/mosaic";
import type { IndexablePage } from "@/lib/indexablePages";
import { byShopStatus } from "@/lib/productOrder";
import { resolveSnippet } from "@/lib/snippets";
import type { Media, Portfolio, Price } from "@/payload-types";

/* Контент сайта из Payload в виде, удобном компонентам. Только для серверных компонентов.
   Читается из базы на каждый запрос (страницы force-dynamic), поэтому правки из админки видны сразу.
   Общий кэш (unstable_cache) не используем: сброс тега живёт только в памяти процесса, и после
   перезапуска сервера страница показывала устаревшие данные из .next/cache. cache() из React —
   только чтобы не ходить в базу дважды за один запрос */

export type PortfolioItem = {
  id: string;
  title: string;
  type: string;
  /** Пропорции фото (ширина / высота) */
  ratio: number;
  /** Стартовое число лайков (до появления общего счётчика) */
  likes: number;
  src: string;
};

export type Review = {
  id: string;
  name: string;
  score: number;
  text: string;
  work?: PortfolioItem;
};

export type FaqTopic = {
  /** Якорь раздела: /faq#topic-3 */
  id: string;
  title: string;
  questions: { question: string; answer: string }[];
};

export type LevelId = "easy" | "medium" | "hard";

export type Level = {
  id: LevelId;
  title: string;
  /** Цены этого уровня: роспись и эскиз (по желанию). 0 или пусто — «по договорённости» */
  paintingPrice: number;
  sketchPrice: number;
  /** Сложность 1–3 по порядку уровней, для шкалы мазками */
  difficulty: number;
  photo: string;
  lead: string;
  points: string[];
};

/** Слагаемое итоговой цены без цены по уровням (чехол, доставка): зависит от клиента, только текст */
export type PriceExtra = {
  icon: IconName;
  title: string;
  text: string;
};

export { formatPrice } from "@/lib/formatPrice";

const LEVEL_IDS: LevelId[] = ["easy", "medium", "hard"];

const mediaUrl = (media: number | Media | null | undefined) =>
  typeof media === "object" && media?.url ? media.url : "";

const payload = () => getPayload({ config });

const toPortfolioItem = (doc: {
  id: number;
  title: string;
  type: string;
  likes?: number | null;
  photo: number | Media;
}): PortfolioItem => {
  const photo = typeof doc.photo === "object" ? doc.photo : null;
  return {
    id: String(doc.id),
    title: doc.title,
    type: doc.type,
    ratio: photo?.width && photo.height ? photo.width / photo.height : 4 / 5,
    likes: doc.likes ?? 0,
    src: mediaUrl(photo),
  };
};

/** Данные оператора из админки («Оператор»). Незаполненное поле — пустая строка */
export type Operator = { fullName: string; inn: string; email: string };

export const getOperator = cache(async (): Promise<Operator> => {
  // Нужны в подвале каждой страницы, в том числе 404: без этого Next читал бы базу при сборке
  await connection();
  const operator = await (await payload()).findGlobal({ slug: "operator", depth: 0 });
  return {
    fullName: operator.fullName?.trim() ?? "",
    inn: operator.inn?.trim() ?? "",
    email: operator.email?.trim() ?? "",
  };
});

/** Заголовок и описание страницы: из админки («SEO»), а пустое — из кода. Единственное место, где они
    выбираются: метаданные страницы берут их отсюда (src/lib/pageMetadata.ts) */
export const getSnippet = cache(async (path: IndexablePage) => {
  const stored = await (await payload()).findGlobal({ slug: "seo", depth: 0 });
  return resolveSnippet(path, stored);
});

/** Работы в порядке из админки. limit — сколько нужно странице: главной хватает трёх */
export const getPortfolio = cache(async (limit = 500): Promise<PortfolioItem[]> => {
  const { docs } = await (
    await payload()
  ).find({ collection: "portfolio", sort: "_order", limit, depth: 1 });
  return docs.map(toPortfolioItem);
});

/** Ячейки мозаики (mosaicField) в порядке slot1…slotN: работа или null, если ячейка пустая.
    Пустую ячейку ничем не заполняем — на сайте она остаётся прозрачной */
const readMosaic = (
  group: Record<string, number | Portfolio | null | undefined> | null | undefined,
  layouts: readonly MosaicLayout[],
): (PortfolioItem | null)[] =>
  mosaicSlots(layouts).map((slot) => {
    const work = group?.[slot];
    return work && typeof work === "object" ? toPortfolioItem(work) : null;
  });

/** Ячейки мозаики на главной из админки («Главная»). draft — черновик для превью (isPreview) */
export const getShowcase = cache(async (draft = false): Promise<(PortfolioItem | null)[]> => {
  // depth 2: работа из связи и фото внутри неё
  const home = await (await payload()).findGlobal({ slug: "home", depth: 2, draft });
  return readMosaic(home.showcase, HOME_MOSAIC);
});

/** Страницы мозаики портфолио из админки («Страницы → Портфолио»), ячейки — mosaicSlots(PORTFOLIO_MOSAIC).
    Страницы без единой работы пропускаем. Ни одной страницы — все работы портфолио по порядку.
    draft — черновик для превью (isPreview) */
export const getPortfolioPages = cache(
  async (draft = false): Promise<(PortfolioItem | null)[][]> => {
    const settings = await (
      await payload()
    ).findGlobal({ slug: "portfolio-page", depth: 2, draft });
    const pages = (settings.pages ?? [])
      .map((page) => readMosaic(page.works, PORTFOLIO_MOSAIC))
      .filter((cells) => cells.some(Boolean));
    if (pages.length > 0) return pages;
    const perPage = mosaicSlots(PORTFOLIO_MOSAIC).length;
    const portfolio = await getPortfolio();
    return Array.from({ length: Math.ceil(portfolio.length / perPage) }, (_, page) =>
      portfolio.slice(page * perPage, (page + 1) * perPage),
    );
  },
);

export const getReviews = cache(async (): Promise<Review[]> => {
  const { docs } = await (
    await payload()
  ).find({
    collection: "reviews",
    where: { published: { equals: true } },
    sort: "_order",
    limit: 100,
    depth: 2,
  });
  return docs.map((doc) => ({
    id: String(doc.id),
    name: doc.name,
    score: doc.score,
    text: doc.text,
    work: doc.work && typeof doc.work === "object" ? toPortfolioItem(doc.work) : undefined,
  }));
});

export const getFaq = cache(async (): Promise<FaqTopic[]> => {
  const { docs } = await (
    await payload()
  ).find({ collection: "faq-topics", sort: "_order", limit: 100 });
  return docs.map((doc) => ({
    id: `topic-${doc.id}`,
    title: doc.title,
    questions: (doc.questions ?? []).map(({ question, answer }) => ({ question, answer })),
  }));
});

/** Страница открыта в Live Preview админки: ?preview в адресе и запрос от вошедшего пользователя.
    Тогда страница показывает черновик, посетителю с ?preview — как обычно опубликованное */
export async function isPreview(searchParams: Promise<{ preview?: string | string[] }>) {
  if ((await searchParams).preview === undefined) return false;
  const { user } = await (await payload()).auth({ headers: await headers() });
  return Boolean(user);
}

/** «Цены» ещё ни разу не заполняли (новая база): уровней нет, и названий у них тоже — не показываем */
const hasLevels = (prices: Price) => LEVEL_IDS.some((id) => prices[id]?.title);

/** draft — черновик из админки вместо опубликованного (только для превью, см. isPreview) */
export const getPrices = cache(
  async (draft = false): Promise<{ levels: Level[]; extras: PriceExtra[] }> => {
    const prices = await (await payload()).findGlobal({ slug: "prices", depth: 1, draft });
    if (!hasLevels(prices)) return { levels: [], extras: [] };
    const levels = LEVEL_IDS.map((id, index): Level => ({
      id,
      title: prices[id].title,
      paintingPrice: prices.painting[id],
      sketchPrice: prices.sketch[id],
      difficulty: index + 1,
      photo: mediaUrl(prices[id].photo),
      lead: prices[id].lead,
      points: (prices[id].points ?? []).map((point) => point.text),
    }));
    const extras: PriceExtra[] = [
      { icon: "phone", title: "Чехол", text: prices.caseNote },
      { icon: "truck", title: "Доставка", text: prices.deliveryNote },
    ];
    return { levels, extras };
  },
);

export type LevelOption = { id: LevelId; title: string };

/** Уровни для выбора в форме заказа — с теми же названиями из админки, что на странице цен */
export const getLevelOptions = cache(async (): Promise<LevelOption[]> => {
  const prices = await (await payload()).findGlobal({ slug: "prices", depth: 0 });
  return hasLevels(prices) ? LEVEL_IDS.map((id) => ({ id, title: prices[id].title })) : [];
});

export type ProductStatus = "available" | "reserved" | "sold";

export type Product = {
  id: string;
  title: string;
  phoneModel: string;
  price: number;
  status: ProductStatus;
  description: string;
  /** Пропорции фото (ширина / высота) */
  ratio: number;
  src: string;
};

const toProduct = (doc: {
  id: number;
  title: string;
  phoneModel: string;
  price: number;
  status: ProductStatus;
  description?: string | null;
  photo: number | Media;
}): Product => {
  const photo = typeof doc.photo === "object" ? doc.photo : null;
  return {
    id: String(doc.id),
    title: doc.title,
    phoneModel: doc.phoneModel,
    price: doc.price,
    status: doc.status,
    description: doc.description ?? "",
    ratio: photo?.width && photo.height ? photo.width / photo.height : 4 / 5,
    src: mediaUrl(photo),
  };
};

/** Готовые чехлы для витрины — только отмеченные «Показывать на сайте».
    Сначала в наличии, потом забронированные, в конце проданные (src/lib/productOrder.ts) */
export const getProducts = cache(async (): Promise<Product[]> => {
  const { docs } = await (
    await payload()
  ).find({
    collection: "products",
    where: { visible: { equals: true } },
    sort: "_order",
    limit: 200,
    depth: 1,
  });
  return byShopStatus(docs.map(toProduct));
});

/** Один чехол для формы заказа (/order?product=id). Скрытый или несуществующий — undefined */
export const getProduct = cache(async (id: string): Promise<Product | undefined> => {
  if (!/^\d+$/.test(id)) return undefined;
  const { docs } = await (
    await payload()
  ).find({
    collection: "products",
    where: { and: [{ id: { equals: Number(id) } }, { visible: { equals: true } }] },
    limit: 1,
    depth: 1,
  });
  return docs[0] ? toProduct(docs[0]) : undefined;
});
