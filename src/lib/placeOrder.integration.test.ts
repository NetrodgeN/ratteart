import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import configPromise from "@payload-config";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres/drizzle";
import {
  commitTransaction,
  createLocalReq,
  getPayload,
  initTransaction,
  type Migration,
  type Payload,
} from "payload";
import sharp from "sharp";
import { afterAll, afterEach, beforeAll, expect, test } from "vitest";
import { migrations } from "@/migrations";
import { CONSENT_VERSION } from "./consentVersion";
import type { OrderRequest } from "./orderRequest";
import { placeOrder } from "./placeOrder";
import { switchProductStatus } from "./productStatus";

/* Настоящий PostgreSQL: проверяются транзакция и блокировка, а их подделка ничего не доказала бы.
   База отдельная и пустая (vitest.integration.config.ts), загрузки — во временном каталоге */

const uploads = mkdtempSync(path.join(tmpdir(), "chehole-uploads-"));
const orderFilesDir = path.join(uploads, "order-files");

let payload: Payload;
let png: Buffer;
let photo: number;

beforeAll(async () => {
  // Тесты стирают данные: с другим конфигом Vitest (например, из IDE) это была бы база разработки
  if (!new URL(process.env.DATABASE_URL ?? "").pathname.endsWith("_test"))
    throw new Error("Запускай через pnpm test:integration: нужна отдельная база _test");
  const config = await configPromise;
  for (const collection of config.collections)
    if (collection.upload) collection.upload.staticDir = path.join(uploads, collection.slug);
  // onInit читает таблицы, а они появятся только после миграций
  payload = await getPayload({ config, disableOnInit: true });
  await payload.db.migrate({ migrations: migrations as unknown as Migration[] });

  png = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#f0a" } })
    .png()
    .toBuffer();
  const media = await payload.create({
    collection: "media",
    data: { alt: "E2E фото" },
    file: { data: png, mimetype: "image/png", name: "photo.png", size: png.length },
  });
  photo = media.id;
}, 120_000);

afterEach(async () => {
  await payload.delete({ collection: "orders", where: { id: { exists: true } } });
  await payload.delete({ collection: "products", where: { id: { exists: true } } });
});

afterAll(async () => {
  await payload?.destroy();
  rmSync(uploads, { recursive: true, force: true });
});

const client = {
  name: "E2E Аня",
  email: "anya@example.com",
  telegram: "anya_cases",
  idea: "Котик на луне",
};

const file = (name: string) => new File([new Uint8Array(png)], name, { type: "image/png" });

const createProduct = async (data: { status?: "available" | "sold"; visible?: boolean } = {}) =>
  (
    await payload.create({
      collection: "products",
      data: {
        title: "E2E чехол",
        phoneModel: "iPhone 16",
        price: 1000,
        photo,
        status: "available",
        visible: true,
        ...data,
      },
    })
  ).id;

const ready = (productId: number): OrderRequest => ({
  ...client,
  subject: { kind: "ready", productId },
});

const custom = (): OrderRequest => ({
  ...client,
  level: "medium",
  subject: {
    kind: "custom",
    phoneModel: "Pixel 9",
    design: { layers: [] },
    preview: file("preview.png"),
    sources: [file("source-1.png"), file("source-2.png")],
    references: [file("reference-1.png")],
  },
});

const statusOf = async (id: number) =>
  (await payload.findByID({ collection: "products", id, depth: 0 })).status;
const countOrders = async () => (await payload.count({ collection: "orders" })).totalDocs;
const countFiles = async () => (await payload.count({ collection: "order-files" })).totalDocs;
/** Сколько запросов к тестовой базе ждут чужую блокировку */
const waitingForLock = async () => {
  const { drizzle } = payload.db as unknown as PostgresAdapter;
  const { rows } = await drizzle.execute(sql`
    SELECT count(*)::int AS waiting FROM pg_stat_activity
    WHERE datname = current_database() AND wait_event_type = 'Lock'`);
  return rows[0].waiting;
};
const filesOnDisk = () => (existsSync(orderFilesDir) ? readdirSync(orderFilesDir) : []);

test("готовый чехол: заказ с моделью чехла, чехол забронирован", async () => {
  const product = await createProduct();
  const placed = await placeOrder(payload, ready(product));
  if (!placed.ok) throw new Error(placed.reason);

  const order = await payload.findByID({ collection: "orders", id: placed.orderId, depth: 0 });
  expect(order).toMatchObject({
    ...client,
    product,
    phoneModel: "iPhone 16",
    status: "new",
    consentVersion: CONSENT_VERSION,
  });
  expect(await statusOf(product)).toBe("reserved");
});

test("чехол бронирует другой покупатель: заявка ждёт его и получает отказ", async () => {
  const product = await createProduct();
  // Чужая бронь ещё не зафиксирована: placeOrder видит чехол в наличии и встаёт в очередь за его строкой.
  // Просто несколько одновременных заявок гонку не ловили: на деле они выполнялись по очереди
  const rival = await createLocalReq({}, payload);
  await initTransaction(rival);
  let placed: ReturnType<typeof placeOrder>;
  try {
    expect(await switchProductStatus(rival, product, "available", "reserved")).toBe(true);
    placed = placeOrder(payload, ready(product));
    await expect.poll(waitingForLock, { timeout: 10_000 }).toBe(1);
  } finally {
    await commitTransaction(rival);
  }

  expect(await placed).toEqual({ ok: false, reason: "product_taken" });
  expect(await countOrders()).toBe(0);
});

test.each([
  ["проданный", { status: "sold" }],
  ["скрытый", { visible: false }],
] as const)("%s чехол не купить, его статус не меняется", async (_name, data) => {
  const product = await createProduct(data);
  const before = await statusOf(product);
  expect(await placeOrder(payload, ready(product))).toEqual({
    ok: false,
    reason: "product_taken",
  });
  expect(await statusOf(product)).toBe(before);
  expect(await countOrders()).toBe(0);
});

test("заказ не сохранился — бронь снята", async () => {
  const product = await createProduct();
  // Пустую идею коллекция не примет: ошибка возникает уже после брони
  expect(await placeOrder(payload, { ...ready(product), idea: "" })).toEqual({
    ok: false,
    reason: "save_failed",
  });
  expect(await statusOf(product)).toBe("available");
  expect(await countOrders()).toBe(0);
});

test("свой дизайн: макет, картинки и референсы лежат в заказе отдельно", async () => {
  const placed = await placeOrder(payload, custom());
  if (!placed.ok) throw new Error(placed.reason);

  const order = await payload.findByID({ collection: "orders", id: placed.orderId, depth: 1 });
  const filename = (prefix: string) => ({
    filename: expect.stringMatching(new RegExp(`^${prefix}-`)),
  });
  expect(order).toMatchObject({
    phoneModel: "Pixel 9",
    level: "medium",
    design: { layers: [] },
    preview: filename("preview"),
    sources: [filename("source-1"), filename("source-2")],
    references: [filename("reference-1")],
  });
  expect(filesOnDisk()).toHaveLength(4);
});

test("заказ не сохранился — его файлов нет ни в базе, ни на диске", async () => {
  expect(await placeOrder(payload, { ...custom(), idea: "" })).toEqual({
    ok: false,
    reason: "save_failed",
  });
  expect(await countFiles()).toBe(0);
  expect(filesOnDisk()).toEqual([]);
});
