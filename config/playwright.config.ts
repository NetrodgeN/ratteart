import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

// Браузер открывает localhost: dev-сервер Next отдаёт JS только своему origin, на 127.0.0.1 страница не гидрируется.
// Проверка запуска сервера идёт из Node, а он резолвит localhost в ::1, где dev-сервер не слушает, — поэтому 127.0.0.1
const baseURL = "http://localhost:8443";
const serverURL = "http://127.0.0.1:8443";

// Конфиг лежит в config/: относительные пути ниже считаются от этой папки, а не от корня проекта
const root = fileURLToPath(new URL("..", import.meta.url));

// TEST_ADMIN_* для проверки заказов через API Payload (путь от папки запуска — корня проекта)
process.loadEnvFile(".env");

export default defineConfig({
  testDir: "../tests",
  globalSetup: "../tests/global-setup.ts",
  globalTeardown: "../tests/global-teardown.ts",
  outputDir: "../reports/playwright/results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "../reports/playwright/html" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // Если dev-сервер уже запущен (pnpm dev) — тесты используют его
  webServer: {
    command: "pnpm dev",
    cwd: root,
    url: serverURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
