import { defineConfig, devices } from "@playwright/test";

// Браузер открывает localhost: dev-сервер Next отдаёт JS только своему origin, на 127.0.0.1 страница не гидрируется.
// Проверка запуска сервера идёт из Node, а он резолвит localhost в ::1, где dev-сервер не слушает, — поэтому 127.0.0.1
// TEST_ADMIN_* для проверки заказов через API Payload; DEV_PORT — свой порт для второго worktree
process.loadEnvFile(".env");
const port = process.env.DEV_PORT ?? "8443";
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
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // Если dev-сервер уже запущен (pnpm dev) — тесты используют его
  webServer: {
    command: `pnpm exec next dev -p ${port}`,
    url: serverURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
