import config from "@payload-config";
import { cache } from "react";
import { getPayload } from "payload";
import type { IconName } from "@/components/Icon/Icon";
import { SHOWCASE_SIZE, SHOWCASE_SLOTS } from "@/globals/Home";
import { isRealPrice } from "@/lib/formatPrice";
import type { Media } from "@/payload-types";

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
  /** Подпись латиницей под названием и в шапке таблицы */
  label: string;
  stars: number;
  photo: string;
  lead: string;
  points: string[];
};

export type PriceRow = {
  icon: IconName;
  title: string;
  note: string;
} & ({ prices: Record<LevelId, number> } | { text: string });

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

/** Работы в порядке из админки. limit — сколько нужно странице: главной хватает трёх */
export const getPortfolio = cache(async (limit = 500): Promise<PortfolioItem[]> => {
  const { docs } = await (
    await payload()
  ).find({ collection: "portfolio", sort: "_order", limit, depth: 1 });
  return docs.map(toPortfolioItem);
});

/** Работы для мозаики на главной по ячейкам из админки («Главная»). Пустая ячейка (или повтор уже
    стоящей работы) получает следующую работу портфолио, которой ещё нет в мозаике. Первую работу
    портфолио в запас не берём: она уже висит в первом экране главной. Работ мало — мозаика короче */
export const getShowcase = cache(async (): Promise<PortfolioItem[]> => {
  const [home, portfolio] = await Promise.all([
    // depth 2: работа из связи и фото внутри неё
    (await payload()).findGlobal({ slug: "home", depth: 2 }),
    getPortfolio(SHOWCASE_SIZE * 2 + 1),
  ]);
  const used = new Set<string>();
  const chosen = SHOWCASE_SLOTS.map((slot) => {
    const work = home.showcase?.[slot as keyof typeof home.showcase];
    if (!work || typeof work !== "object") return null;
    const item = toPortfolioItem(work);
    if (used.has(item.id)) return null;
    used.add(item.id);
    return item;
  });
  const spare = portfolio.slice(1).filter((item) => !used.has(item.id));
  return chosen.flatMap((item) => {
    const filled = item ?? spare.shift();
    return filled ? [filled] : [];
  });
});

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

export const getPrices = cache(async (): Promise<{ levels: Level[]; rows: PriceRow[] }> => {
  const prices = await (await payload()).findGlobal({ slug: "prices", depth: 1 });
  const levels = LEVEL_IDS.map((id, index): Level => ({
    id,
    title: prices[id].title,
    label: id,
    stars: index + 1,
    photo: mediaUrl(prices[id].photo),
    lead: prices[id].lead,
    points: (prices[id].points ?? []).map((point) => point.text),
  }));
  const rows: PriceRow[] = [
    { icon: "pencil", title: "Разработка эскиза", note: "опционально", prices: prices.sketch },
    { icon: "brush", title: "Роспись чехла", note: "основная услуга", prices: prices.painting },
    { icon: "phone", title: "Чехол", note: "входит в итоговую цену", text: prices.caseNote },
    { icon: "truck", title: "Доставка", note: "входит в итоговую цену", text: prices.deliveryNote },
  ];
  return { levels, rows };
});

/** Короткие подписи уровней для прейскуранта на главной. Не из админки: там длинные названия
    для страницы цен, и род у них разный */
const LEVEL_SHORT_TITLES: Record<LevelId, string> = {
  easy: "Лёгкий",
  medium: "Средний",
  hard: "Сложный",
};

export type PaintingPrice = { id: LevelId; title: string; price: number };

/** Цены росписи по уровням для главной — из админки, как и таблица цен.
    Уровни без настоящей цены (0 или пусто) не показываем. «от N ₽» — lowestPrice по этому списку */
export const getPaintingPrices = cache(async (): Promise<PaintingPrice[]> => {
  const prices = await (await payload()).findGlobal({ slug: "prices", depth: 0 });
  return LEVEL_IDS.flatMap((id) => {
    const price = prices.painting[id];
    return isRealPrice(price) ? [{ id, title: LEVEL_SHORT_TITLES[id], price }] : [];
  });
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

/** Готовые чехлы для витрины — только отмеченные «Показывать на сайте» */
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
  return docs.map(toProduct);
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
