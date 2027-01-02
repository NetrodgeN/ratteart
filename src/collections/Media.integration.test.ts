import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import configPromise from "@payload-config";
import type { MigrateUpArgs, PostgresAdapter } from "@payloadcms/db-postgres";
import { createLocalReq, getPayload, type Migration, type Payload } from "payload";
import sharp from "sharp";
import { afterAll, beforeAll, expect, test } from "vitest";
import { migrations } from "@/migrations";
import { up } from "@/migrations/20270102_110658_upright_media_sizes";

/* Размеры вертикального фото, которое телефон сохранил лёжа с пометкой о повороте в EXIF:
   по ним сайт строит рамку просмотра */

const uploads = mkdtempSync(path.join(tmpdir(), "chehole-media-"));

let payload: Payload;
let rotated: Buffer;

beforeAll(async () => {
  // Тесты стирают данные: с другим конфигом Vitest (например, из IDE) это была бы база разработки
  if (!new URL(process.env.DATABASE_URL ?? "").pathname.endsWith("_test"))
    throw new Error("Запускай через pnpm test:integration: нужна отдельная база _test");
  const config = await configPromise;
  for (const collection of config.collections)
    if (collection.upload) collection.upload.staticDir = path.join(uploads, collection.slug);
  payload = await getPayload({ config, disableOnInit: true });
  await payload.db.migrate({ migrations: migrations as unknown as Migration[] });
  rotated = await sharp({ create: { width: 40, height: 20, channels: 3, background: "#f0a" } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
}, 120_000);

afterAll(async () => {
  await payload?.destroy();
  rmSync(uploads, { recursive: true, force: true });
});

const photo = (name: string) => ({
  data: rotated,
  mimetype: "image/jpeg",
  name,
  size: rotated.length,
});

const upload = (name: string) =>
  payload.create({ collection: "media", data: { alt: "E2E фото" }, file: photo(name) });

/** Запись, как до исправления: файл с пометкой, в базе размеры без поворота */
async function uploadOld(name: string) {
  const { id } = await upload(name);
  writeFileSync(path.join(uploads, "media", name), rotated);
  await payload.update({ collection: "media", id, data: { width: 40, height: 20 } });
  return id;
}

const sizeOf = (id: number) => payload.findByID({ collection: "media", id });

test("у загруженного фото в базе размеры с учётом поворота", async () => {
  expect(await upload("new.jpg")).toMatchObject({ width: 20, height: 40 });
});

test("фото от невошедшего отклоняется без обработки", async () => {
  const file = photo("stranger.jpg");
  const request = payload.create({
    collection: "media",
    data: { alt: "E2E фото" },
    file,
    overrideAccess: false,
  });
  await expect(request).rejects.toMatchObject({ status: 403 });
  // Обработка заменила бы data
  expect(file.data).toBe(rotated);
});

test("миграция исправляет раньше загруженные фото и переживает потерянный файл", async () => {
  const lost = await upload("lost.jpg");
  rmSync(path.join(uploads, "media", "lost.jpg"));
  const old = await uploadOld("old.jpg");

  const { drizzle } = payload.db as unknown as PostgresAdapter;
  const req = await createLocalReq({}, payload);
  await up({ db: drizzle as unknown as MigrateUpArgs["db"], payload, req });

  expect(await sizeOf(old)).toMatchObject({ width: 20, height: 40 });
  expect(await sizeOf(lost.id)).toMatchObject({ width: 20, height: 40 });
});

test("миграция не трогает фото, которое изменили во время неё", async () => {
  const id = await uploadOld("cropped.jpg");
  const { drizzle } = payload.db as unknown as PostgresAdapter;
  let changed = false;
  const db = {
    execute: async (query: Parameters<typeof drizzle.execute>[0]) => {
      const result = await drizzle.execute(query);
      // Сразу после выборки фото обрезали в админке: имя прежнее, размеры новые
      if (!changed) {
        changed = true;
        await payload.update({ collection: "media", id, data: { width: 30, height: 10 } });
      }
      return result;
    },
  };
  const req = await createLocalReq({}, payload);
  await up({ db: db as unknown as MigrateUpArgs["db"], payload, req });

  expect(await sizeOf(id)).toMatchObject({ width: 30, height: 10 });
});
