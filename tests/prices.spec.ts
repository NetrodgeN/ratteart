import { expect, test } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/prices");
});

test("на этикетке уровня цены из админки", async ({ page }) => {
  // Цены из seed; toLocaleString("ru-RU") разделяет разряды неразрывным пробелом
  const price = (level: string) => page.locator(`#level-${level} .level-price`);
  await expect(price("easy")).toContainText(/3\s000 ₽/);
  await expect(price("medium")).toContainText(/6\s000 ₽/);
  await expect(price("hard")).toContainText(/9\s000 ₽/);
  await expect(price("medium")).toContainText(/с эскизом — 8\s000 ₽/);
});

test("три уровня сложности со шкалой", async ({ page }) => {
  const levels = page.locator(".level");
  await expect(levels).toHaveCount(3);
  await expect(levels.locator(".level-rating .is-on")).toHaveCount(1 + 2 + 3);
});

test("«Заказать» на карточке уровня открывает заявку с этим уровнем", async ({ page }) => {
  await page
    .locator("#level-medium")
    .getByRole("link", { name: /Заказать/ })
    .click();
  await expect(page).toHaveURL(/\/order$/);
  await expect(page.locator('select[name="level"]')).toHaveValue("medium");
});

test("кнопка под «Не знаешь, какой уровень» сбрасывает выбранный раньше уровень", async ({
  page,
}) => {
  await page
    .locator("#level-hard")
    .getByRole("link", { name: /Заказать/ })
    .click();
  await expect(page.locator('select[name="level"]')).toHaveValue("hard");
  await page.goto("/prices");
  await page.locator(".wall-note").getByRole("link", { name: "Заказать роспись" }).click();
  await expect(page).toHaveURL(/\/order$/);
  await expect(page.locator('select[name="level"]')).toHaveValue("");
});

test("кнопка ведёт к заказу", async ({ page }) => {
  // В шапке тоже есть «Заказать роспись» — берём кнопку из блока в конце страницы
  await page.locator(".wall-note").getByRole("link", { name: "Заказать роспись" }).click();
  await expect(page).toHaveURL(/\/order$/);
});
