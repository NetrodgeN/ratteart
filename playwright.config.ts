import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig, devices } from "@playwright/test";

// Браузер открывает localhost: dev-сервер Next отдаёт JS только своему origin, на 127.0.0.1 страница не гидрируется.
// Проверка запуска сервера идёт из Node, а он резолвит localhost в ::1, где dev-сервер не слушает, — поэтому 127.0.0.1
// TEST_ADMIN_* для проверки заказов через API Payload, DEV_PORT — порт dev-сервера (scripts/next.js)
process.loadEnvFile(".env");
// Выдуманный номер счётчика: проверяется согласие на аналитику, запросы к Яндексу перехватываются.
// С уже запущенным сервером тестам счётчика нужен `pnpm dev:test` (tests/devServer.js)
Object.assign(process.env, parseEnv(readFileSync("tests/counter.env", "utf8")));

const port = process.env.DEV_PORT || "8443";
const baseURL = `http://localhost:${port}`;
const serverURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./tests/global-setup.ts",
  globalTeardown: "./tests/global-teardown.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    // Страховка для контекстов без фикстуры: настоящий Яндекс из тестового браузера недостижим
    launchOptions: {
      args: ["--host-resolver-rules=MAP mc.yandex.ru ~NOTFOUND, MAP mc.yandex.com ~NOTFOUND"],
    },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // Если dev-сервер уже запущен (pnpm dev) — тесты используют его
  webServer: {
    command: "pnpm dev",
    env: {
      TELEGRAM_NOTIFICATIONS_ENABLED: "true",
      TELEGRAM_E2E: "true",
      TELEGRAM_BOT_TOKEN: "",
      TELEGRAM_CHAT_ID: "",
    },
    url: serverURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
