/* Начальное наполнение базы: портфолио, отзывы, готовые чехлы, вопросы, цены, мозаика главной.
   Запуск: pnpm seed. Каждая часть заполняется, только если она пустая, — правки из админки не затираются */
import config from "@payload-config";
import path from "path";
import { getPayload } from "payload";
import { faqSeed } from "./faq";
import { portfolioSeed, reviewsSeed } from "./portfolio";
import { levelsSeed, priceTableSeed } from "./prices";
import { HOME_MOSAIC, mosaicSlots } from "../lib/mosaic";
import { productsSeed } from "./products";

const payload = await getPayload({ config });
const log = (message: string) => payload.logger.info(`seed: ${message}`);

// --- Портфолио ---
const portfolioIds = new Map<string, { id: number; photo: number }>();
if ((await payload.count({ collection: "portfolio" })).totalDocs === 0) {
  for (const item of portfolioSeed) {
    const media = await payload.create({
      collection: "media",
      data: { alt: item.title },
      filePath: path.resolve("public/portfolio", item.file),
    });
    const doc = await payload.create({
      collection: "portfolio",
      data: { title: item.title, type: item.type, likes: item.likes, photo: media.id },
    });
    portfolioIds.set(item.key, { id: doc.id, photo: media.id });
  }
  log(`портфолио — ${portfolioSeed.length} работ`);
} else {
  // Портфолио уже есть: находим стартовые работы по названию (для отзывов и цен)
  const { docs } = await payload.find({ collection: "portfolio", limit: 500, depth: 0 });
  for (const item of portfolioSeed) {
    const doc = docs.find((d) => d.title === item.title);
    if (doc) portfolioIds.set(item.key, { id: doc.id, photo: doc.photo as number });
  }
}

// --- Отзывы ---
if ((await payload.count({ collection: "reviews" })).totalDocs === 0) {
  for (const review of reviewsSeed) {
    await payload.create({
      collection: "reviews",
      data: {
        name: review.name,
        score: review.score,
        text: review.text,
        work: portfolioIds.get(review.work)?.id,
      },
    });
  }
  log(`отзывы — ${reviewsSeed.length}`);
}

// --- Готовые чехлы ---
if ((await payload.count({ collection: "products" })).totalDocs === 0) {
  // Если стартовые работы из портфолио уже заменены, берём по очереди фото тех работ, что есть сейчас
  const { docs: works } = await payload.find({
    collection: "portfolio",
    sort: "_order",
    limit: productsSeed.length,
    depth: 0,
  });
  for (const [index, { photo, ...product }] of productsSeed.entries()) {
    const photoId =
      portfolioIds.get(photo)?.photo
      ?? (works.length ? (works[index % works.length].photo as number) : undefined);
    if (!photoId) throw new Error("Нет фото для готовых чехлов: сначала нужно портфолио");
    await payload.create({ collection: "products", data: { ...product, photo: photoId } });
  }
  log(`готовые чехлы — ${productsSeed.length}`);
}

// --- Вопросы ---
if ((await payload.count({ collection: "faq-topics" })).totalDocs === 0) {
  for (const topic of faqSeed) {
    await payload.create({
      collection: "faq-topics",
      data: { title: topic.title, questions: topic.questions },
    });
  }
  log(`вопросы — ${faqSeed.length} тем`);
}

// --- Цены ---
const prices = await payload.findGlobal({ slug: "prices", depth: 0 });
if (prices.sketch?.easy == null) {
  const level = (id: keyof typeof levelsSeed) => {
    const { photo, points, ...rest } = levelsSeed[id];
    const photoId = portfolioIds.get(photo)?.photo;
    if (!photoId) throw new Error(`Нет фото «${photo}» для уровня ${id}: сначала нужно портфолио`);
    return { ...rest, photo: photoId, points: points.map((text) => ({ text })) };
  };
  await payload.updateGlobal({
    slug: "prices",
    data: { easy: level("easy"), medium: level("medium"), hard: level("hard"), ...priceTableSeed },
  });
  log("цены");
}

// --- Мозаика на главной ---
// Пустые ячейки сайт не заполняет сам, поэтому без сида на свежей базе блок «Работы» пропал бы.
// Первую работу пропускаем: она уже в первом экране главной
const home = await payload.findGlobal({ slug: "home", depth: 0 });
const slots = mosaicSlots(HOME_MOSAIC);
if (slots.every((slot) => !home.showcase?.[slot as keyof typeof home.showcase])) {
  const { docs: showcaseWorks } = await payload.find({
    collection: "portfolio",
    sort: "_order",
    limit: slots.length + 1,
    depth: 0,
  });
  const ids = showcaseWorks.slice(1).map((work) => work.id);
  await payload.updateGlobal({
    slug: "home",
    data: { showcase: Object.fromEntries(slots.map((slot, index) => [slot, ids[index] ?? null])) },
  });
  log(`мозаика главной — ${Math.min(ids.length, slots.length)} работ`);
}

log("готово");
process.exit(0);
