/* Мутационные тесты (pnpm test:mutation): Stryker портит код по одному месту за раз
   и проверяет, что юнит-тесты это замечают. Выживший мутант — место, которое тесты не проверяют.
   Отчёт: reports/mutation/index.html */

/** @type {import("@stryker-mutator/api/core").PartialStrykerOptions} */
export default {
  testRunner: "vitest",
  // Явно: с pnpm Stryker не находит плагин сам — ищет его рядом с собой, а pnpm держит пакеты раздельно
  plugins: ["@stryker-mutator/vitest-runner"],
  // Stryker переписывает tsconfig через JS API TypeScript, а у TypeScript 7 (нативный) его нет — падает.
  // Переписывать и не нужно: в tsconfig.json нет extends и references за пределы проекта.
  // Несуществующий файл — штатный способ пропустить этот шаг
  tsconfigFile: "tsconfig.stryker-skip.json",
  // В песочницу копируем только нужное тестам: весь проект — долго, а ссылки в .claude/skills на Windows дают EPERM
  ignorePatterns: ["/*", "!/src", "!/vitest.config.ts", "!/tsconfig.json", "!/package.json"],
  // Только модули, у которых есть юнит-тесты; новые добавлять сюда вместе с тестами
  mutate: [
    "src/lib/telegram.ts",
    "src/lib/orderValidation.ts",
    "src/lib/orderRequest.ts",
    "src/lib/orderNumber.ts",
    "src/lib/caseDesign.ts",
    "src/lib/formatPrice.ts",
    "src/lib/zoomView.ts",
    "src/lib/mosaic.ts",
    "src/lib/mosaicBlocks.ts",
    "src/lib/crop.ts",
    "src/lib/swipe.ts",
    "src/lib/flash.ts",
    "src/lib/productOrder.ts",
    "src/lib/uniqueFilename.ts",
    "src/lib/uprightPhoto.ts",
    "src/lib/waitForRelease.ts",
  ],
  coverageAnalysis: "perTest",
  reporters: ["clear-text", "progress", "html"],
  htmlReporter: { fileName: "reports/mutation/index.html" },
  tempDirName: ".stryker-tmp",
  thresholds: { high: 90, low: 75, break: null },
};
