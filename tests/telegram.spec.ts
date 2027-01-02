import { sql } from "@payloadcms/db-postgres/drizzle";
import { drizzle } from "@payloadcms/db-postgres/drizzle/node-postgres";
import { auth, expect, test } from "./fixtures";

test("переключатель Telegram и проверка прав", async ({
  page,
  request,
  baseURL,
  keepGlobal,
  isMobile,
}) => {
  test.setTimeout(90000);
  // Основное и мобильное окно используют один глобал. Меняем его только в одном проекте.
  if (!isMobile) await keepGlobal("telegram");
  const endpoint = "/api/telegram/check";
  expect((await request.post(endpoint)).status()).toBe(403);
  await page
    .context()
    .addCookies([{ name: "payload-token", value: process.env.TEST_ADMIN_TOKEN!, url: baseURL! }]);
  await page.goto("/admin/globals/telegram");
  const toggle = page.getByLabel("Уведомления о новых заказах");
  await expect(toggle).toBeAttached();
  if (!isMobile) {
    const initial = await toggle.isChecked();
    const settings = await request.post("/api/globals/telegram", {
      ...auth(),
      data: { enabled: !initial },
    });
    expect(settings.ok()).toBe(true);
    await page.reload();
    await expect(toggle).toBeChecked({ checked: !initial });
  }
  const check = page.getByRole("button", { name: "Проверить Telegram" });
  if (await page.getByText("Отключено на сервере").count()) {
    await expect(check).toHaveCount(0);
  } else {
    await check.click();
    await expect(page.getByText("Проверочное сообщение отправлено")).toBeVisible();
  }
  const fake = await page.getByText("Тестовый режим").count();
  const retry = async () => {
    const createdOrder = await request.post("/api/orders", {
      ...auth(),
      data: {
        name: `E2E Telegram ${Date.now()}`,
        email: "e2e@example.com",
        consentAt: new Date().toISOString(),
      },
    });
    expect(createdOrder.ok()).toBe(true);
    const orderId = (await createdOrder.json()).doc.id;
    const db = drizzle(process.env.DATABASE_URL!);
    try {
      // Готовим только состояние окончательной ошибки для этого тестового заказа.
      await db.execute(
        sql`INSERT INTO telegram_outbox(order_id,state,attempts,message,due_at) VALUES (${orderId},'failed',3,'E2E Telegram',NULL)`,
      );
      await page.goto(`/admin/collections/orders/${orderId}`);
      await expect(page.getByText("Telegram · Ошибка доставки")).toBeVisible();
      await page.getByRole("button", { name: "Отправить повторно" }).click();
      await expect(page.getByText("Telegram · Отправлено")).toBeVisible();
      await expect(page.getByText("Попыток — 4")).toBeVisible();
      await expect(page.getByText("Telegram · Ошибка доставки")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Отправить повторно" })).toHaveCount(0);
    } finally {
      await db.$client.end();
      await request.delete(`/api/orders/${orderId}`, auth());
    }
  };
  if (!isMobile && fake) {
    expect(
      (await request.post("/api/telegram/retry", { data: { id: 1, attempts: 0 } })).status(),
    ).toBe(403);
    expect(
      (await request.post("/api/globals/telegram", { ...auth(), data: { enabled: true } })).ok(),
    ).toBe(true);
    await retry();
    await page.goto("/admin/globals/telegram");
  }
  const email = `e2e-telegram-${Date.now()}@chehole.test`;
  const password = `E2e-${Date.now()}-artist`;
  const created = await request.post("/api/users", {
    ...auth(),
    data: { email, password, role: "artist" },
  });
  expect(created.ok()).toBe(true);
  const id = (await created.json()).doc.id;
  try {
    const login = await request.post("/api/users/login", { data: { email, password } });
    const token = (await login.json()).token;
    await page.context().addCookies([{ name: "payload-token", value: token, url: baseURL! }]);
    await page.reload();
    await expect(toggle).toBeEnabled();
    await expect(check).toHaveCount(0);
    expect((await page.request.post(endpoint)).status()).toBe(403);
    if (!isMobile && fake) await retry();
  } finally {
    await request.delete(`/api/users/${id}`, auth());
  }
});
