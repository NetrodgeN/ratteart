import {expect, test} from "@playwright/test";

test.beforeEach(async ({page}) => {
    await page.goto("/prices");
});

test("в таблице цены по уровням сложности", async ({page}) => {
    // Ячейка с иконкой на телефоне скрыта, поэтому берём только ячейки с ценой
    const prices = (name: string) => page.getByRole("row")
        .filter({has: page.getByRole("rowheader", {name})})
        .getByRole("cell")
        .filter({hasText: "₽"});

    // toLocaleString("ru-RU") разделяет разряды неразрывным пробелом
    await expect(prices("Разработка эскиза")).toHaveText([/1\s000 ₽/, /2\s000 ₽/, /3\s000 ₽/]);
    await expect(prices("Роспись чехла")).toHaveText([/3\s000 ₽/, /6\s000 ₽/, /9\s000 ₽/]);
});

test("три уровня сложности с рейтингом", async ({page}) => {
    const levels = page.locator(".level");
    await expect(levels).toHaveCount(3);
    await expect(levels.locator(".level-rating .is-on")).toHaveCount(1 + 2 + 3);
});

test("кнопка ведёт к заказу", async ({page}) => {
    await page.getByRole("link", {name: "Перейти к заказу"}).click();
    await expect(page).toHaveURL(/\/order$/);
});
