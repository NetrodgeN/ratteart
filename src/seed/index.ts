/* Начальное наполнение базы: портфолио, отзывы, готовые чехлы, вопросы, цены.
   Запуск: pnpm seed. Каждая часть заполняется, только если она пустая, — правки из админки не затираются */
import config from "@payload-config";
import path from "path";
import {getPayload} from "payload";
import {faqSeed} from "./faq";
import {portfolioSeed, reviewsSeed} from "./portfolio";
import {levelsSeed, priceTableSeed} from "./prices";
import {productsSeed} from "./products";

const payload = await getPayload({config});
const log = (message: string) => payload.logger.info(`seed: ${message}`);

// --- Портфолио ---
const portfolioIds = new Map<string, {id: number; photo: number}>();
if ((await payload.count({collection: "portfolio"})).totalDocs === 0) {
    for (const item of portfolioSeed) {
        const media = await payload.create({
            collection: "media",
            data: {alt: item.title},
            filePath: path.resolve("public/portfolio", item.file),
        });
        const doc = await payload.create({
            collection: "portfolio",
            data: {title: item.title, type: item.type, likes: item.likes, photo: media.id},
        });
        portfolioIds.set(item.key, {id: doc.id, photo: media.id});
    }
    log(`портфолио — ${portfolioSeed.length} работ`);
} else {
    // Портфолио уже есть: находим стартовые работы по названию (для отзывов и цен)
    const {docs} = await payload.find({collection: "portfolio", limit: 500, depth: 0});
    for (const item of portfolioSeed) {
        const doc = docs.find((d) => d.title === item.title);
        if (doc) portfolioIds.set(item.key, {id: doc.id, photo: doc.photo as number});
    }
}

// --- Отзывы ---
if ((await payload.count({collection: "reviews"})).totalDocs === 0) {
    for (const review of reviewsSeed) {
        await payload.create({
            collection: "reviews",
            data: {name: review.name, score: review.score, text: review.text, work: portfolioIds.get(review.work)?.id},
        });
    }
    log(`отзывы — ${reviewsSeed.length}`);
}

// --- Готовые чехлы ---
if ((await payload.count({collection: "products"})).totalDocs === 0) {
    // Если стартовые работы из портфолио уже заменены, берём по очереди фото тех работ, что есть сейчас
    const {docs: works} = await payload.find({collection: "portfolio", sort: "_order", limit: productsSeed.length, depth: 0});
    for (const [index, {photo, ...product}] of productsSeed.entries()) {
        const photoId = portfolioIds.get(photo)?.photo ?? (works.length ? works[index % works.length].photo as number : undefined);
        if (!photoId) throw new Error("Нет фото для готовых чехлов: сначала нужно портфолио");
        await payload.create({collection: "products", data: {...product, photo: photoId}});
    }
    log(`готовые чехлы — ${productsSeed.length}`);
}

// --- Вопросы ---
if ((await payload.count({collection: "faq-topics"})).totalDocs === 0) {
    for (const topic of faqSeed) {
        await payload.create({collection: "faq-topics", data: {title: topic.title, questions: topic.questions}});
    }
    log(`вопросы — ${faqSeed.length} тем`);
}

// --- Цены ---
const prices = await payload.findGlobal({slug: "prices", depth: 0});
if (prices.sketch?.easy == null) {
    const level = (id: keyof typeof levelsSeed) => {
        const {photo, points, ...rest} = levelsSeed[id];
        const photoId = portfolioIds.get(photo)?.photo;
        if (!photoId) throw new Error(`Нет фото «${photo}» для уровня ${id}: сначала нужно портфолио`);
        return {...rest, photo: photoId, points: points.map((text) => ({text}))};
    };
    await payload.updateGlobal({
        slug: "prices",
        data: {easy: level("easy"), medium: level("medium"), hard: level("hard"), ...priceTableSeed},
    });
    log("цены");
}

log("готово");
process.exit(0);
