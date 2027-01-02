import { execSync } from "node:child_process";
import type { FullConfig } from "@playwright/test";
import { cleanupTestData } from "./cleanup";

/** Перед тестами: стартовый контент (только в пустую базу) и тестовый админ — через него тесты проверяют заказы */
export default async function globalSetup(config: FullConfig) {
  execSync("pnpm seed", { stdio: "inherit" });
  execSync("pnpm payload run tests/seed-test-admin.ts", { stdio: "inherit" });

  // Один вход на все тесты: одновременные входы одного пользователя в Payload перетирают сессии друг друга,
  // и токен из параллельного теста внезапно перестаёт действовать. Сервер к этому моменту уже запущен (webServer)
  const baseURL = config.projects[0].use.baseURL;
  const response = await fetch(`${baseURL}/api/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.TEST_ADMIN_EMAIL,
      password: process.env.TEST_ADMIN_PASSWORD,
    }),
  });
  if (!response.ok) throw new Error(`Не удалось войти тестовым админом: ${response.status}`);
  process.env.TEST_ADMIN_TOKEN = (await response.json()).token;

  const mode = await fetch(`${baseURL}/api/telegram/mode`, {
    headers: { Authorization: `JWT ${process.env.TEST_ADMIN_TOKEN}` },
  });
  if (!mode.ok || (await mode.json()).live)
    throw Error("Для Playwright нужен сервер без реальной отправки в Telegram");

  // Остатки прошлого прогона, прерванного до global-teardown (например, Ctrl+C)
  await cleanupTestData(baseURL!, process.env.TEST_ADMIN_TOKEN!);
}
