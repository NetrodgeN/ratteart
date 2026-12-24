import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { getPayload } from "payload";
import { expect, test } from "vitest";

/* Схема базы на сервере приходит только из миграций (src/migrations). Тест сравнивает схему из конфига
   Payload со снимком последней миграции и падает, если её забыли создать. База не нужна */
const migrationsDir = path.resolve("src/migrations");

test("у схемы из конфига Payload есть миграция", { timeout: 60_000 }, async () => {
  process.env.PAYLOAD_SECRET ||= "schema-check";
  const { default: config } = await import("./payload.config");
  const payload = await getPayload({ config, disableDBConnect: true, disableOnInit: true });
  const { generateDrizzleJson } = payload.db.requireDrizzleKit();
  // id и prevId у каждого снимка свои
  const tables = ({ id: _id, prevId: _prevId, ...schema }: Record<string, unknown>) => schema;

  const latest =
    existsSync(migrationsDir)
    && readdirSync(migrationsDir)
      .filter((file) => file.endsWith(".json"))
      .sort()
      .reverse()[0];
  const snapshot = latest ? JSON.parse(readFileSync(path.join(migrationsDir, latest), "utf8")) : {};
  const current = JSON.parse(JSON.stringify(await generateDrizzleJson(payload.db.schema)));

  expect(
    tables(current),
    "Схема изменилась без миграции: pnpm payload migrate:create <название>",
  ).toEqual(tables(snapshot));
});
