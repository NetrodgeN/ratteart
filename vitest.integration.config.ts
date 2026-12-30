import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/* Интеграционные тесты (pnpm test:integration): код вместе с настоящим PostgreSQL, src/**\/*.integration.test.ts.
   Отдельно от vitest.config.ts: юнит-тестам, хуку pre-push и Stryker база не нужна.
   База своя — «<имя из DATABASE_URL>_test» на том же сервере: Payload создаёт её сам, а перед прогоном
   очищает, и таблицы строятся из миграций. Базу разработки тесты не трогают */
process.loadEnvFile(".env");
const url = new URL(process.env.DATABASE_URL ?? "");
url.pathname += "_test";

export default defineConfig({
  resolve: {
    alias: {
      "@payload-config": fileURLToPath(new URL("./src/payload.config.ts", import.meta.url)),
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.integration.test.ts"],
    environment: "node",
    // База одна на все файлы, и каждый начинает с её очистки
    fileParallelism: false,
    testTimeout: 30_000,
    env: {
      DATABASE_URL: url.href,
      DB_PUSH: "false",
      PAYLOAD_DROP_DATABASE: "true",
    },
  },
});
