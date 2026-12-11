import { fileURLToPath } from "node:url";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

/* Юнит-тесты (pnpm test:unit) лежат рядом с кодом. Playwright-спеки из tests/ сюда не попадают — у них свой раннер.
   - node: чистая логика, src/**\/*.test.ts
   - browser: то, чему нужен настоящий браузер (canvas, кодирование картинок), src/**\/*.browser.test.ts.
     Chromium и WebKit (движок Safari). WebKit из Playwright на Windows, в отличие от Safari, кодирует WebP —
     ветку Safari без WebP в compressImage тесты имитируют сами */
export default defineConfig({
  // Конфиг лежит в config/, а include и reportsDirectory считаются от корня проекта
  root: fileURLToPath(new URL("..", import.meta.url)),
  resolve: {
    alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.browser.test.ts"],
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          name: "browser",
          include: ["src/**/*.browser.test.ts"],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            screenshotFailures: false,
            instances: [{ browser: "chromium" }, { browser: "webkit" }],
          },
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      reporter: ["text", "html"],
      reportsDirectory: "reports/coverage",
    },
  },
});
