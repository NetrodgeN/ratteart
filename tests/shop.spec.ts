import {
  acceptConsents,
  auth,
  expect,
  prepareAnalytics,
  test,
  type Page,
  type Route,
} from "./fixtures";

for (const scenario of ["две одновременные заявки", "ошибка создания заказа"] as const) {
  test(`бронь готового чехла: ${scenario}`, async ({ page, browser, request }, testInfo) => {
    const name = `E2E ${scenario} ${testInfo.project.name} ${Date.now()}`;
    const work = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0];
    const created = await request.post("/api/products", {
      ...auth(),
      data: {
        title: name,
        phoneModel: "iPhone E2E",
        price: 1000,
        visible: true,
        status: "available",
        photo: work.photo,
      },
    });
    expect(created.ok()).toBe(true);
    const { id } = (await created.json()).doc;
    const orders = `/api/orders?where[product][equals]=${id}&depth=0`;
    const product = `/api/products/${id}`;
    const prepare = async (tab: Page, email: string) => {
      await tab.goto(`/order?product=${id}`);
      await tab.getByLabel("Как тебя зовут?").fill(name);
      await tab.getByLabel("Твоя почта").fill(email);
      await tab.getByLabel("Твой Telegram").fill("@e2e_client");
      await acceptConsents(tab);
    };
    const send = (tab: Page) => tab.getByRole("button", { name: "Отправить Соне" }).click();
    try {
      if (scenario === "ошибка создания заказа") {
        // Две точки пройдут проверку формы, но Payload отклонит поле после хука бронирования.
        await prepare(page, "e2e..test@example.com");
        await send(page);
        await expect(page.getByText(/Не получилось отправить заявку/)).toBeVisible();
        expect((await (await request.get(orders, auth())).json()).totalDocs).toBe(0);
        expect((await (await request.get(product, auth())).json()).status).toBe("available");
      } else {
        // У каждого покупателя свой черновик. Успех одного не очищает поля другого.
        const second = await browser.newContext();
        try {
          await prepareAnalytics(second);
          await second.route("https://t.me/**", (route) => route.abort());
          const tabs = [page, await second.newPage()];
          const pending = new Map<Page, Route>();
          await Promise.all(
            tabs.map(async (tab, index) => {
              await prepare(tab, `e2e${index}@example.com`);
              await tab.route(
                (url) => url.pathname === "/order",
                (route) => {
                  if (route.request().method() !== "POST") return route.continue();
                  pending.set(tab, route);
                },
              );
            }),
          );
          await Promise.all(tabs.map(send));
          // Пропускаем обе заявки к серверу только после отправки обеих форм.
          await expect.poll(() => pending.size).toBe(2);
          await Promise.all([...pending.values()].map((route) => route.continue()));
          const outcomes = await Promise.all(
            tabs.map(async (tab) => {
              const result = tab
                .getByRole("heading", { name: "Заявка отправлена!" })
                .or(tab.getByText(/Этот чехол уже забронировали/));
              await expect(result).toBeVisible();
              return result.textContent();
            }),
          );
          expect(outcomes).toContainEqual(expect.stringContaining("уже забронировали"));
          expect(outcomes).toContainEqual(expect.stringContaining("Заявка отправлена"));
          expect((await (await request.get(orders, auth())).json()).totalDocs).toBe(1);
          expect((await (await request.get(product, auth())).json()).status).toBe("reserved");
        } finally {
          await second.close();
        }
      }
    } finally {
      await request.delete(orders, auth());
      await request.delete(product, auth());
    }
  });
}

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
    await acceptConsents(page);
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
