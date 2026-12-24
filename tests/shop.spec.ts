import { expect, test } from "./fixtures";

test("покупка готового чехла: заявка с чехлом, чехол забронирован", async ({
  page,
  request,
}, testInfo) => {
  // Токен из tests/global-setup.ts — свой вход здесь сбивал бы сессии параллельных тестов
  const auth = { headers: { Authorization: `JWT ${process.env.TEST_ADMIN_TOKEN}` } };

  // Свой чехол для теста — с фото любой работы из портфолио
  const work = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0];
  const title = `E2E чехол ${testInfo.project.name} ${Date.now()}`;
  const created = await request.post("/api/products", {
    ...auth,
    data: {
      title,
      phoneModel: "iPhone E2E",
      price: 1234,
      status: "available",
      visible: true,
      photo: work.photo,
    },
  });
  expect(created.ok()).toBe(true);
  const product = (await created.json()).doc;
  const name = `E2E shop ${testInfo.project.name} ${Date.now()}`;

  try {
    await page.goto("/shop");
    const card = page.locator(".product-card", { hasText: title });
    await expect(card).toContainText("1 234 ₽");

    // Клик по фото открывает предпросмотр, из него можно сразу купить
    await card.getByRole("button", { name: `Рассмотреть «${title}»` }).click();
    const preview = page.getByRole("dialog", { name: title });
    await expect(preview).toContainText("iPhone E2E · 1 234 ₽");
    // Только этот экземпляр: листать к другим чехлам нельзя
    await expect(preview.getByRole("button", { name: "Следующее фото" })).toHaveCount(0);
    await page.keyboard.press("ArrowRight");
    await expect(preview).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(preview).toHaveCount(0);

    await card.getByRole("link", { name: "Купить" }).click();
    await expect(page).toHaveURL(new RegExp(`/order\\?product=${product.id}$`));
    await expect(page.locator(".order-design")).toContainText(title);

    // В заявке выбранный чехол тоже можно рассмотреть
    await page.getByRole("button", { name: `Рассмотреть «${title}»` }).click();
    await expect(page.getByRole("dialog", { name: title })).toBeVisible();
    await page.getByRole("button", { name: "Закрыть" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByLabel("Как тебя зовут?").fill(name);
    await page.getByLabel("Твоя почта").fill("e2e@example.com");
    await page.getByLabel("Твой Telegram").fill("@e2e_client");
    await page.getByLabel(/Я согласен\(на\) на обработку/).check();
    await page.getByRole("button", { name: "Отправить Соне" }).click();
    await expect(page.getByRole("heading", { name: "Заявка отправлена!" })).toBeVisible();

    const orders = await (
      await request.get(`/api/orders?where[name][equals]=${encodeURIComponent(name)}&depth=0`, auth)
    ).json();
    expect(orders.docs[0]).toMatchObject({ product: product.id, phoneModel: "iPhone E2E" });

    // Купить забронированный уже нельзя
    expect((await (await request.get(`/api/products/${product.id}`, auth)).json()).status).toBe(
      "reserved",
    );
    await page.goto("/shop");
    await expect(
      page.locator(".product-card", { hasText: title }).getByRole("link", { name: "Купить" }),
    ).toHaveCount(0);

    // Брошенный заказ удалили: чехол снова в продаже
    await request.delete(`/api/orders/${orders.docs[0].id}`, auth);
    expect((await (await request.get(`/api/products/${product.id}`, auth)).json()).status).toBe(
      "available",
    );
  } finally {
    await request.delete(`/api/products/${product.id}`, auth);
  }
});

test("скрытый чехол не виден посетителям", async ({ request }) => {
  const { docs } = await (await request.get("/api/products?limit=200&depth=0")).json();
  expect(docs.every((doc: { visible: boolean }) => doc.visible)).toBe(true);
  expect((await request.post("/api/products", { data: { title: "взлом" } })).status()).toBe(403);
});
