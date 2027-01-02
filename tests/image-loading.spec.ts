import type { Locator, Page } from "@playwright/test";
import { expect, prepareAnalytics, test } from "./fixtures";

/* Пока фото грузится: скелетон в ячейках мозаики и кольцо в просмотре */

/** Держит ответы с фото, пока не вызовут release(); fail — вместо фото ошибка */
async function holdPhotos(page: Page, { fail = false } = {}) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/_next\/image/, async (route) => {
    await released;
    await (fail ? route.abort() : route.continue());
  });
  return () => release();
}

/** Скелетон и кольцо исчезают и при ошибке, поэтому загрузку самого фото проверяем отдельно */
const expectLoaded = (image: Locator) =>
  expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);

// waitUntil: событие load ждало бы сами фото
const openPortfolio = (page: Page) => page.goto("/portfolio", { waitUntil: "domcontentloaded" });

for (const fail of [false, true]) {
  test(`скелетон в мозаике и кольцо в просмотре исчезают: ${fail ? "фото не загрузилось" : "фото загрузилось"}`, async ({
    page,
  }) => {
    const release = await holdPhotos(page, { fail });
    await openPortfolio(page);
    const card = page.locator(".portfolio-card").first();
    await expect(card.locator(".skeleton")).toBeVisible();

    const dialog = page.getByRole("dialog");
    // До гидратации клик ничего не открывает
    await expect(async () => {
      await card.click({ timeout: 1000 });
      await expect(dialog).toBeVisible({ timeout: 1000 });
    }).toPass();
    const spinner = dialog.getByRole("progressbar", { name: "Фото загружается" });
    await expect(spinner).toBeVisible();

    release();
    await expect(spinner).toHaveCount(0);
    await expect(dialog.locator(".zoomable-image")).toHaveCSS("opacity", "1");
    await expect(card.locator(".skeleton")).toHaveCount(0);
    if (!fail) {
      await expectLoaded(dialog.locator(".zoomable-image"));
      await expectLoaded(card.locator("img"));
    }
  });
}

test("без JavaScript фото мозаики видно поверх скелетона", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  await prepareAnalytics(context);
  const page = await context.newPage();
  await page.goto("/portfolio");
  const card = page.locator(".portfolio-card").first();
  const order = await card.evaluate((tile) => [...tile.children].map((child) => child.tagName));
  expect(order).toEqual(["SPAN", "IMG"]);
  await expect(card.locator("img")).toHaveCSS("opacity", "1");
  await expectLoaded(card.locator("img"));
  await context.close();
});

const places = [
  { name: "первый экран главной", path: "/", photo: ".gl-hero .gl-frame-inner" },
  { name: "отзыв на главной", path: "/", photo: ".review.is-selected .review-photo" },
  { name: "уровень на странице цен", path: "/prices", photo: ".level-photo:visible" },
  { name: "готовый чехол", path: "/shop", photo: ".product-card-photo" },
];

for (const { name, path, photo } of places) {
  test(`скелетон исчезает после загрузки фото: ${name}`, async ({ page }) => {
    const release = await holdPhotos(page);
    await page.goto(path, { waitUntil: "domcontentloaded" });
    const place = page.locator(photo).first();
    test.skip((await place.count()) === 0, "в базе нет такого фото");
    // Фото ниже экрана начинает грузиться, только когда до него докрутили
    await place.scrollIntoViewIfNeeded();
    await expect(place.locator(".skeleton")).toBeVisible();

    release();
    await expect(place.locator(".skeleton")).toHaveCount(0);
    await expectLoaded(place.locator("img"));
  });
}
