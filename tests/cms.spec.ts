import {expect, test} from "@playwright/test";

test("правка в админке сразу видна на сайте", async ({page, request, isMobile}) => {
    // Меняет общие данные (global «Цены») — запускаем в одном проекте, чтобы desktop и mobile не мешали друг другу
    test.skip(isMobile, "достаточно одного прогона");

    const login = await request.post("/api/users/login", {
        data: {email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD},
    });
    const auth = {headers: {Authorization: `JWT ${(await login.json()).token}`}};
    const original = (await (await request.get("/api/globals/prices", auth)).json()).caseNote as string;
    const changed = `Проверка CMS ${Date.now()}`;

    try {
        // Сначала страница со старым значением — проверяем, что после правки она именно обновилась
        await page.goto("/prices");
        await expect(page.getByText(original)).toBeVisible();

        expect((await request.post("/api/globals/prices", {...auth, data: {caseNote: changed}})).ok()).toBe(true);
        await page.reload();
        await expect(page.getByText(changed)).toBeVisible();
    } finally {
        await request.post("/api/globals/prices", {...auth, data: {caseNote: original}});
    }
});

test("контент недоступен для изменения без входа", async ({request}) => {
    expect((await request.post("/api/globals/prices", {data: {caseNote: "взлом"}})).status()).toBe(403);
    expect((await request.post("/api/portfolio", {data: {title: "взлом"}})).status()).toBe(403);
});
