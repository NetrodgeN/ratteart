import {expect, test} from "@playwright/test";

const pages = [
    {path: "/", title: "Привет!"},
    {path: "/portfolio", title: "Портфолио"},
    {path: "/prices", title: "Прайс-лист"},
    {path: "/constructor", title: "Конструктор чехла"},
    {path: "/order"},
];

for (const {path, title} of pages) {
    test(`страница ${path} открывается без ошибок`, async ({page}) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));

        await page.goto(path);
        await expect(page.locator(".site-header")).toBeVisible();
        if (title) {
            await expect(page.getByRole("heading", {level: 1, name: title})).toBeVisible();
        }

        // Нет горизонтальной прокрутки ни на десктопе, ни на телефоне
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(0);
        expect(errors).toEqual([]);
    });
}

for (const {path} of pages) {
    test(`контент ${path} не выходит за края лэйаута`, async ({page}) => {
        await page.goto(path);
        const outside = await page.evaluate(() => {
            const layout = document.querySelector(".page-layout")!.getBoundingClientRect();
            return [...document.querySelectorAll(".page-layout *")]
                .filter((el) => {
                    const box = el.getBoundingClientRect();
                    return box.width > 0 && (box.left < layout.left - 1 || box.right > layout.right + 1);
                })
                .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`);
        });
        expect(outside).toEqual([]);
    });
}

test("у всех страниц одна ширина контента", async ({page}) => {
    const widths = new Set<number>();
    for (const {path} of pages) {
        await page.goto(path);
        const box = await page.locator(".page-layout").boundingBox();
        widths.add(Math.round(box!.width));
    }
    expect(widths.size).toBe(1);
});

test("активный пункт меню подсвечен", async ({page, isMobile}) => {
    test.skip(isMobile, "на телефоне меню спрятано в бургер");
    await page.goto("/prices");
    await expect(page.locator(".header-nav [aria-current=page]")).toHaveText("Цены");
});
