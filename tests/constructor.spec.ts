import {expect, test} from "@playwright/test";

test("приветствие при первом заходе: не закрывается мимо окна, второй раз не показывается", async ({page}) => {
    await page.goto("/constructor");
    const welcome = page.getByRole("dialog", {name: "Создадим твой чехол?"});
    await expect(welcome).toBeVisible();

    // Клик по затемнению и Esc окно не закрывают
    await page.mouse.click(5, 5);
    await page.keyboard.press("Escape");
    await expect(welcome).toBeVisible();

    await welcome.getByRole("button", {name: "Начать без изображения"}).click();
    await expect(welcome).toBeHidden();

    await page.reload();
    await expect(page.locator(".constructor")).toBeVisible();
    await expect(welcome).toBeHidden();
});

test("приветствие: «Загрузить изображение» кладёт картинку на чехол", async ({page}) => {
    await page.goto("/constructor");
    const welcome = page.getByRole("dialog", {name: "Создадим твой чехол?"});

    const chooser = page.waitForEvent("filechooser");
    await welcome.getByRole("button", {name: "Загрузить изображение"}).click();
    await (await chooser).setFiles("public/portfolio/work-01.jpg");

    await expect(welcome).toBeHidden();
    await expect(page.locator(".preview-empty")).toBeHidden();
});
