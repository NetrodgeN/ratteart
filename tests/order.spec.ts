import {type APIRequestContext, expect, test} from "@playwright/test";

// 1×1 красный пиксель — картинка «клиента» в макете
const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

const design = {
    phone: {width: 71.5, height: 147.6, radius: 10, frame: 3},
    camera: {shape: "square", x: 6, y: 6, width: 30, height: 30, radius: 8},
    layers: [{id: "l1", name: "dot", src: PIXEL, naturalWidth: 1, naturalHeight: 1, cx: 35, cy: 70, width: 40, height: 40, rotation: 0, flipX: false}],
};

/** Токен тестового админа (создаётся в tests/global-setup.ts) */
async function adminToken(request: APIRequestContext) {
    const response = await request.post("/api/users/login", {
        data: {email: process.env.TEST_ADMIN_EMAIL, password: process.env.TEST_ADMIN_PASSWORD},
    });
    expect(response.ok()).toBe(true);
    return (await response.json()).token as string;
}

async function findOrder(request: APIRequestContext, token: string, name: string) {
    const response = await request.get(`/api/orders?where[name][equals]=${encodeURIComponent(name)}&depth=1`, {
        headers: {Authorization: `JWT ${token}`},
    });
    return (await response.json()).docs[0];
}

async function fillForm(page: import("@playwright/test").Page, name: string) {
    await page.getByLabel("Как тебя зовут?").fill(name);
    await page.getByLabel("Куда написать?").fill("@e2e_test");
    await page.getByLabel("Модель телефона").fill("iPhone 16");
    await page.getByLabel("Уровень сложности").selectOption("medium");
    await page.getByLabel("Твоя идея").fill("Тестовый заказ из Playwright");
}

test("заявка с макетом из конструктора попадает в админку", async ({page, request, playwright, baseURL}, testInfo) => {
    const name = `E2E ${testInfo.project.name} ${Date.now()}`;
    await page.goto("/order");
    await page.evaluate((value) => localStorage.setItem("constructor-order-design", JSON.stringify(value)), design);
    await page.reload();
    await expect(page.getByText("Макет из конструктора")).toBeVisible();

    await fillForm(page, name);
    await page.getByLabel(/Согласен\(на\) на обработку/).check();
    await page.getByRole("button", {name: "отправить заявку"}).click();
    await expect(page.getByRole("heading", {name: "Заявка отправлена!"})).toBeVisible();

    // Макет после отправки убран из браузера
    expect(await page.evaluate(() => localStorage.getItem("constructor-order-design"))).toBeNull();

    const token = await adminToken(request);
    const order = await findOrder(request, token, name);
    expect(order).toMatchObject({status: "new", contact: "@e2e_test", phoneModel: "iPhone 16", level: "medium"});
    expect(order.consentAt).toBeTruthy();
    expect(order.preview?.mimeType).toBe("image/png");
    expect(order.sources).toHaveLength(1);
    // Картинки в JSON макета заменены ссылками на файлы
    expect(order.design.layers[0].src).toBe("source:0");

    // Файлы заказов не видны без входа в админку (новый контекст — без cookie после логина)
    const anonymous = await playwright.request.newContext({baseURL});
    expect((await anonymous.get(order.preview.url)).status()).toBe(403);
    await anonymous.dispose();

    // Убираем за собой
    const auth = {headers: {Authorization: `JWT ${token}`}};
    await request.delete(`/api/orders/${order.id}`, auth);
    for (const file of [order.preview, ...order.sources]) await request.delete(`/api/order-files/${file.id}`, auth);
});

test("без согласия заявка не отправляется", async ({page, request}, testInfo) => {
    const name = `E2E no-consent ${testInfo.project.name} ${Date.now()}`;
    await page.goto("/order");
    await fillForm(page, name);
    await page.getByRole("button", {name: "отправить заявку"}).click();

    await expect(page.getByRole("heading", {name: "Для связи со мной"})).toBeVisible();
    expect(await findOrder(request, await adminToken(request), name)).toBeUndefined();
});

test("заказы недоступны без входа", async ({request}) => {
    const response = await request.get("/api/orders");
    expect(response.status()).toBe(403);
});
