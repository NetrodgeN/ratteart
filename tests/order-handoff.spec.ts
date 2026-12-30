import { acceptConsents, auth, expect, test } from "./fixtures";

/* Экран после заявки: Telegram открывает только клиент, ник Сони копируется нажатием */

test("заявка без пожеланий принимается, Telegram сам не открывается, ник копируется", async ({
  page,
  context,
  request,
}, testInfo) => {
  const name = `E2E handoff ${testInfo.project.name} ${Date.now()}`;
  const findOrder = async () =>
    (
      await (
        await request.get(`/api/orders?where[name][equals]=${encodeURIComponent(name)}`, auth())
      ).json()
    ).docs[0];
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await context.route("https://t.me/**", (route) => route.abort());
  await page.clock.install();
  try {
    await page.goto("/order");
    await page.getByLabel("Как тебя зовут?").fill(name);
    await page.getByLabel("Твоя почта").fill("e2e@example.com");
    await page.getByLabel("Твой Telegram").fill("@e2e_client");
    await page.getByLabel("Модель телефона").fill("iPhone 16");
    await expect(page.getByLabel("Пожелания к рисунку")).toHaveValue("");
    await acceptConsents(page);
    await page.getByRole("button", { name: "Отправить Соне" }).click();
    await expect(page.getByRole("heading", { name: "Заявка отправлена!" })).toBeVisible();
    const saved = await findOrder();
    expect(saved).toMatchObject({ name, phoneModel: "iPhone 16" });
    expect(saved.idea ?? "").toBe("");

    await page.clock.runFor(10_000);
    expect(context.pages()).toHaveLength(1);

    const hint = page.getByText("Не открылось? Найди меня в Telegram");
    await expect(hint).toHaveCount(0);
    const popup = page.waitForEvent("popup");
    await page.getByRole("link", { name: "Написать мне в Telegram" }).click();
    await (await popup).close();
    await expect(hint).toBeVisible();

    await page.getByRole("button", { name: "Скопировать ник @Sopunka" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Ник скопирован" })).toBeAttached();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("@Sopunka");
  } finally {
    const order = await findOrder();
    if (order) await request.delete(`/api/orders/${order.id}`, auth());
  }
});
