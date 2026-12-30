import { acceptConsents, auth, expect, test, type APIRequestContext, type Page } from "./fixtures";
import { CONSENT_VERSION } from "../src/lib/consentVersion";
import { formatLegalDate } from "../src/lib/formatLegalDate";

/* Согласие на обработку в заказе: страница с текстом, галочка под формой и отметка в самом заказе */

test("страница согласия называет редакцию и ведёт на политику", async ({ page }) => {
  await page.goto("/consent");
  const consent = page.locator("article");

  await expect(consent).toContainText(`Редакция от ${formatLegalDate(CONSENT_VERSION)}`);
  await expect(consent.getByRole("link", { name: /\/privacy$/ })).toHaveAttribute(
    "href",
    "/privacy",
  );
});

test("политика ведёт на согласие", async ({ page }) => {
  await page.goto("/privacy");

  await expect(
    page
      .locator("article")
      .getByRole("link", { name: "согласие на обработку персональных данных" }),
  ).toHaveAttribute("href", "/consent");
});

/** Токен из tests/global-setup.ts — свой вход здесь сбивал бы сессии параллельных тестов */
type Order = { id: number; consentAt: string; consentVersion?: string | null; status: string };

const findOrder = async (request: APIRequestContext, name: string): Promise<Order | undefined> =>
  (
    await (
      await request.get(`/api/orders?where[name][equals]=${encodeURIComponent(name)}`, auth())
    ).json()
  ).docs[0];

async function removeOrder(request: APIRequestContext, name: string) {
  const order = await findOrder(request, name);
  if (order) await request.delete(`/api/orders/${order.id}`, auth());
}

async function fillForm(page: Page, name: string) {
  await page.goto("/order");
  await page.getByLabel("Как тебя зовут?").fill(name);
  await page.getByLabel("Твоя почта").fill("e2e@example.com");
  await page.getByLabel("Твой Telegram").fill("@e2e_client");
  await page.getByLabel("Модель телефона").fill("iPhone 16");
  await page.getByLabel("Пожелания к рисунку").fill("Тестовый заказ из Playwright");
  await acceptConsents(page);
}

const send = (page: Page) => page.getByRole("button", { name: "Отправить Соне" }).click();

test("под формой две обязательные галочки со ссылками на политику и согласие", async ({ page }) => {
  await page.goto("/order");
  const form = page.locator(".order form");

  await expect(form.getByRole("checkbox")).toHaveCount(2);
  for (const checkbox of await form.getByRole("checkbox").all()) {
    await expect(checkbox).toHaveAttribute("required", "");
    await expect(checkbox).not.toBeChecked();
  }
  const consentLink = { name: "Согласием на обработку персональных данных" };
  const policy = form.locator("label", { hasText: "Я ознакомился(-ась)" });
  await expect(policy.getByRole("link", consentLink)).toHaveAttribute("href", "/consent");
  await expect(
    policy.getByRole("link", {
      name: "Политикой обработки персональных данных пользователей сайта",
    }),
  ).toHaveAttribute("href", "/privacy");
  const consent = form.locator("label", { hasText: "Я даю согласие на обработку" });
  await expect(consent.getByRole("link", consentLink)).toHaveAttribute("href", "/consent");
});

test("в заказе — дата согласия и редакция, которые подставил сервер", async ({
  page,
  request,
}, testInfo) => {
  const name = `E2E consent ${testInfo.project.name} ${Date.now()}`;
  try {
    await fillForm(page, name);
    // Подделанные поля формы сервер не слушает
    await page.locator(".order form").evaluate((form) => {
      for (const field of ["consentVersion", "consentAt"]) {
        const input = document.createElement("input");
        Object.assign(input, { type: "hidden", name: field, value: "1999-01-01" });
        form.append(input);
      }
    });
    const before = Date.now();
    await send(page);
    await expect(page.getByRole("heading", { name: "Заявка отправлена!" })).toBeVisible();

    const order = await findOrder(request, name);
    expect(order?.consentVersion).toBe(CONSENT_VERSION);
    expect(Date.parse(order!.consentAt)).toBeGreaterThanOrEqual(before - 1000);
  } finally {
    await removeOrder(request, name);
  }
});

for (const [field, message] of [
  ["consent", "Поставь галочку согласия"],
  ["policy", "Отметь, что прочитал(а) документы"],
]) {
  test(`без отметки ${field} заявку не принимает и сервер: запрос в обход проверки формы`, async ({
    page,
    request,
  }, testInfo) => {
    const name = `E2E bypass ${testInfo.project.name} ${Date.now()}`;
    try {
      let stripped = false;
      // Форма отправляется как обычно, а по дороге из запроса пропадает поле согласия
      await page.route("**/order", async (route) => {
        const body = route.request().postDataBuffer();
        if (route.request().method() !== "POST" || !body) return route.continue();
        const text = body.toString("latin1");
        const boundary = text.slice(0, text.indexOf("\r\n"));
        const parts = text.split(boundary);
        const rest = parts.filter((part) => !new RegExp(`name="[\\d_]*${field}"`).test(part));
        stripped = rest.length === parts.length - 1;
        await route.continue({ postData: Buffer.from(rest.join(boundary), "latin1") });
      });
      await fillForm(page, name);
      await send(page);

      await expect(page.getByText(message)).toBeVisible();
      expect(stripped).toBe(true);
      expect(await findOrder(request, name)).toBeUndefined();
    } finally {
      await removeOrder(request, name);
    }
  });
}

test.describe("отметка о согласии в заказе", () => {
  // REST и админка — в мобильном проекте прогонять то же самое незачем
  test.skip(({ isMobile }) => isMobile, "достаточно одного прогона");

  const createOrder = async (request: APIRequestContext, data: Record<string, unknown> = {}) => {
    const response = await request.post("/api/orders", {
      ...auth(),
      data: {
        name: `E2E consent admin ${Date.now()}`,
        email: "e2e@example.com",
        idea: "тест",
        consentAt: "2026-01-02T03:04:00.000Z",
        ...data,
      },
    });
    expect(response.ok()).toBe(true);
    return (await response.json()).doc as Order;
  };

  const openInAdmin = async (page: Page, baseURL: string, id: number) => {
    await page
      .context()
      .addCookies([{ name: "payload-token", value: process.env.TEST_ADMIN_TOKEN!, url: baseURL }]);
    await page.goto(`/admin/collections/orders/${id}`);
  };

  test("Соня видит редакцию и дату, но изменить их нельзя — ни в админке, ни через API", async ({
    page,
    request,
    baseURL,
  }) => {
    // Заказ с сайта: редакцию через API не задать, поэтому создаём его формой
    const name = `E2E consent locked ${Date.now()}`;
    try {
      await fillForm(page, name);
      await send(page);
      await expect(page.getByRole("heading", { name: "Заявка отправлена!" })).toBeVisible();
      const order = (await findOrder(request, name))!;

      const response = await request.patch(`/api/orders/${order.id}`, {
        ...auth(),
        data: { consentVersion: "1999-01-01", consentAt: "1999-01-01T00:00:00.000Z" },
      });
      expect(response.ok()).toBe(true);
      const saved = await findOrder(request, name);
      expect(saved?.consentVersion).toBe(CONSENT_VERSION);
      expect(saved?.consentAt).toBe(order.consentAt);

      await openInAdmin(page, baseURL!, order.id);
      const version = page.getByLabel("Редакция согласия");
      await expect(version).toHaveValue(CONSENT_VERSION);
      await expect(version).not.toBeEditable();
      // Подпись даты у Payload не связана с полем ввода — ищем по id поля
      const date = page.locator("#field-consentAt input");
      await expect(date).toHaveValue(/^\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}$/);
      await expect(date).not.toBeEditable();
    } finally {
      await removeOrder(request, name);
    }
  });

  test("редакцию нельзя приписать заказу через API, а заказ без неё открывается и сохраняется", async ({
    page,
    request,
    baseURL,
  }) => {
    // Так выглядят и заказы, созданные до появления поля
    const order = await createOrder(request, { consentVersion: "1999-01-01" });
    try {
      expect(order.consentVersion ?? null).toBeNull();

      const response = await request.patch(`/api/orders/${order.id}`, {
        ...auth(),
        data: { status: "discussion", consentVersion: "1999-01-01" },
      });
      expect(response.ok()).toBe(true);
      const saved = (await response.json()).doc as Order;
      expect(saved.status).toBe("discussion");
      expect(saved.consentVersion ?? null).toBeNull();

      await openInAdmin(page, baseURL!, order.id);
      await page.getByLabel("Заметки художника").fill("открылся");
      await page.getByRole("button", { name: "Сохранить" }).click();
      await expect
        .poll(
          async () => (await (await request.get(`/api/orders/${order.id}`, auth())).json()).notes,
        )
        .toBe("открылся");
    } finally {
      await request.delete(`/api/orders/${order.id}`, auth());
    }
  });

  test("без входа заказ через API не создать", async ({ request }) => {
    const response = await request.post("/api/orders", {
      data: { name: "E2E anonymous", idea: "тест", consentAt: new Date().toISOString() },
    });
    expect(response.status()).toBe(403);
  });
});
