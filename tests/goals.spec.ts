/* Цели Метрики и маскировка Вебвизора. Счётчик — подставной (tests/fixtures.ts, fakeMetrika),
   в Яндекс ничего не уходит, t.me тоже перехвачен */
import type { APIRequestContext, Page } from "@playwright/test";
import { expect, fakeMetrika, test } from "./fixtures";

test.use({ analyticsAnswer: "accepted" });

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==",
  "base64",
);
const picture = (name: string) => ({ name, mimeType: "image/png", buffer: PNG });

const auth = () => ({ headers: { Authorization: `JWT ${process.env.TEST_ADMIN_TOKEN}` } });

/** Цели с этой загрузки страницы: [название] или [название, параметры] */
const goals = (page: Page) =>
  page.evaluate(() =>
    (window.__ym ?? []).filter((call) => call[1] === "reachGoal").map((call) => call.slice(2)),
  );

/** Счётчик загружен и отвечает: до этого клик ничего не проверял бы */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForFunction(() => window.__ym);
}

test.beforeEach(async ({ context, page }) => {
  await fakeMetrika(page);
  await context.route(/^https:\/\/t\.me\//, (route) => route.abort());
});

/** Элементы, где введённое или загруженное клиентом видно Вебвизору: текст, атрибуты, значения полей,
    выбранное в списках и картинки из браузера вне ym-hide-content; поля с таким значением ещё и без
    ym-disable-keys */
const leaks = (page: Page, secrets: string[]) =>
  page.evaluate((words) => {
    const has = (value: string | null) => words.some((word) => value?.includes(word));
    return [...document.body.querySelectorAll("*")].flatMap((element) => {
      if (element.closest("script, style, nextjs-portal")) return [];
      const field = element.matches("input, textarea") ? (element as HTMLInputElement) : null;
      // Названия в списке общие для всех, секрет — что выбрано: любое непустое значение
      const chosen = element instanceof HTMLSelectElement && element.value !== "";
      const typed = chosen || (field !== null && has(field.value));
      const shown =
        typed
        || [...element.attributes].some(({ value }) => has(value))
        || [...element.childNodes].some((node) => node.nodeType === 3 && has(node.textContent))
        || /^(blob|data):/.test(element.getAttribute("src") ?? element.getAttribute("href") ?? "");
      if (!shown) return [];
      if (element.closest(".ym-hide-content") && (!typed || element.matches(".ym-disable-keys")))
        return [];
      return [element.outerHTML.slice(0, 120)];
    });
  }, secrets);

const SECRETS = ["Секретов", "secret@example.com", "secret_nick", "Секретфон", "Секретидея"];

async function fillOrder(page: Page, name: string) {
  await page.getByLabel("Как тебя зовут?").fill(name);
  await page.getByLabel("Твоя почта").fill("secret@example.com");
  await page.getByLabel("Твой Telegram").fill("@secret_nick");
  await page.getByLabel("Модель телефона").fill("Секретфон 16");
  await page.getByLabel("Твоя идея").fill("Секретидея для росписи");
}

const consent = (page: Page) => page.getByLabel(/Я согласен\(на\) на обработку/);
const submit = (page: Page) => page.getByRole("button", { name: "Отправить Соне" });

test("заказ: начало один раз, ошибка с кодом причины, отправка после ответа сервера, переход в Telegram", async ({
  page,
}, testInfo) => {
  await open(page, "/order");
  expect(await goals(page)).toEqual([]);

  await page.getByLabel("Как тебя зовут?").pressSequentially("E2E");
  await submit(page).click();
  await expect(page.locator(".order-field-error").first()).toBeVisible();
  expect(await goals(page)).toEqual([["order_start"], ["order_error", { reason: "field_email" }]]);

  await fillOrder(page, `E2E Секретов ${testInfo.project.name} ${Date.now()}`);
  await consent(page).check();
  await page.getByLabel("Уровень сложности").selectOption({ index: 1 });
  await page
    .locator('input[type="file"]')
    .setInputFiles([picture("Секретов.png"), { ...picture("Секретов.pdf"), mimeType: "text/pdf" }]);
  await expect(page.locator(".order-references-list img")).toHaveCount(1);
  await expect(page.locator(".order-references-error")).toContainText("Секретов.pdf");
  expect(await leaks(page, SECRETS)).toEqual([]);

  // Пока сервер не ответил, заявка не считается отправленной
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/order$/, async (route) => {
    if (route.request().method() === "POST") await held;
    await route.continue();
  });
  await submit(page).click();
  await expect(page.getByRole("button", { name: "Отправляем…" })).toBeVisible();
  expect((await goals(page)).map(([goal]) => goal)).not.toContain("order_submit");
  release();

  await expect(page.getByRole("heading", { name: "Заявка отправлена!" })).toBeVisible();
  await expect.poll(async () => (await goals(page)).slice(2)).toEqual([["order_submit"]]);
  // Имя в «Спасибо, …!» берётся из формы
  expect(await leaks(page, ["E2E", "Секрет"])).toEqual([]);

  // Сайт сам открывает Telegram — это тоже переход
  await expect
    .poll(async () => (await goals(page)).slice(3), { timeout: 10_000 })
    .toEqual([["telegram_click", { place: "handoff" }]]);
  await page.getByRole("link", { name: "Написать мне в Telegram" }).click();
  await expect.poll(async () => (await goals(page)).slice(3)).toHaveLength(2);

  expect(JSON.stringify(await page.evaluate(() => window.__ym))).not.toMatch(/secret|Секрет/);
});

test("обрыв сети — order_error network, order_submit нет", async ({ page }) => {
  await open(page, "/order");
  await fillOrder(page, "E2E Секретов сеть");
  await consent(page).check();
  await page.route(/\/order$/, (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue(),
  );
  await submit(page).click();
  await expect(page.locator(".order-error")).toBeVisible();
  expect(await goals(page)).toEqual([["order_start"], ["order_error", { reason: "network" }]]);
});

/** Чехол на витрине, с фото любой работы из портфолио */
async function createProduct(request: APIRequestContext, title: string) {
  const work = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0];
  const created = await request.post("/api/products", {
    ...auth(),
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
  return (await created.json()).doc.id as number;
}

test("«Купить» на витрине и в просмотре — shop_buy; проданный чехол — order_error product_taken", async ({
  page,
  request,
}, testInfo) => {
  const title = `E2E цель ${testInfo.project.name} ${Date.now()}`;
  const id = await createProduct(request, title);
  try {
    await open(page, "/shop");
    const card = page.locator(".product-card", { hasText: title });
    await card.getByRole("button", { name: `Рассмотреть «${title}»` }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Купить" }).click();
    await expect(page).toHaveURL(new RegExp(`/order\\?product=${id}$`));
    expect(await goals(page)).toEqual([["shop_buy"]]);

    await page.goBack();
    await card.getByRole("link", { name: "Купить" }).click();
    await expect(page).toHaveURL(new RegExp(`/order\\?product=${id}$`));
    expect(await goals(page)).toEqual([["shop_buy"], ["shop_buy"]]);

    await page.getByLabel("Как тебя зовут?").fill("E2E покупатель");
    await page.getByLabel("Твоя почта").fill("secret@example.com");
    await page.getByLabel("Твой Telegram").fill("@secret_nick");
    await consent(page).check();
    await request.patch(`/api/products/${id}`, { ...auth(), data: { status: "sold" } });
    await submit(page).click();
    await expect(page.locator(".order-error")).toBeVisible();
    expect((await goals(page)).slice(2)).toEqual([
      ["order_start"],
      ["order_error", { reason: "product_taken" }],
    ]);
  } finally {
    await request.delete(`/api/products/${id}`, auth());
  }
});

test("«Хочу похожий» — want_similar, переход в заказ не задерживается", async ({ page }) => {
  await open(page, "/portfolio");
  await page.locator(".gl-piece, .portfolio-photo, main button:has(img)").first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Хочу похожий" }).click();
  await expect(page).toHaveURL(/\/order$/);
  expect(await goals(page)).toEqual([["want_similar"]]);
});

test("конструктор: начало работы один раз, «Заказать» — constructor_order; картинки клиента скрыты", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await open(page, "/constructor");
  const file = page.locator('.constructor-preview input[type="file"]');
  await expect(file).toBeAttached();
  expect(await goals(page)).toEqual([]);

  await file.setInputFiles({ ...picture("Секретов.gif"), mimeType: "image/gif" });
  await expect(page.locator(".constructor-message")).toContainText("Секретов.gif");
  expect(await leaks(page, ["Секрет"])).toEqual([]);
  expect(await goals(page)).toEqual([]);

  await file.setInputFiles(picture("Секретов.png"));
  await expect.poll(() => goals(page)).toEqual([["constructor_start"]]);
  if (isMobile) {
    await page.getByRole("button", { name: "Готово" }).click();
    await page.getByRole("button", { name: "Варианты" }).click();
  }
  await page.getByRole("button", { name: "Сохранить вариант" }).filter({ visible: true }).click();
  await expect(page.getByRole("button", { name: "Открыть вариант 1" }).first()).toBeAttached();
  expect(await leaks(page, ["Секрет"])).toEqual([]);
  if (isMobile) await page.keyboard.press("Escape");

  await page
    .getByRole("button", { name: isMobile ? "Заказать" : "Заказать с этим рисунком", exact: true })
    .click();
  await expect(page).toHaveURL(/\/order$/);
  await expect(page.getByText("Макет из конструктора")).toBeVisible();
  expect(await goals(page)).toEqual([["constructor_start"], ["constructor_order"]]);
  // Макет на странице заказа — тоже картинка клиента
  expect(await leaks(page, ["Секрет"])).toEqual([]);
});

for (const [path, place, link] of [
  ["/", "home", "Написать в Telegram"],
  ["/faq", "faq", "Написать в Telegram"],
  ["/prices", "footer", /^Telegram @/],
] as const) {
  test(`ссылка на Telegram — telegram_click, место ${place}`, async ({ page }) => {
    await open(page, path);
    await page.getByRole("link", { name: link }).click();
    expect(await goals(page)).toEqual([["telegram_click", { place }]]);
  });
}

test("сбой счётчика не ломает переход", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));
  await open(page, "/portfolio");
  await page.evaluate(() => {
    window.ym = () => {
      throw new Error("counter is broken");
    };
  });
  await page.locator(".gl-piece, .portfolio-photo, main button:has(img)").first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Хочу похожий" }).click();
  await expect(page).toHaveURL(/\/order$/);
  expect(errors).toEqual([]);
});

test("Вебвизор включён", async ({ page }) => {
  await open(page, "/");
  const init = await page.evaluate(() => window.__ym!.find((call) => call[1] === "init"));
  expect(init?.[2]).toMatchObject({ webvisor: true });
});

test.describe("без согласия", () => {
  test.use({ analyticsAnswer: "declined" });

  test("цели не уходят и не ломают страницу", async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await page.goto("/faq");
    await page.getByRole("link", { name: "Написать в Telegram" }).click();
    await page.goto("/order");
    await fillOrder(page, "E2E Секретов отказ");
    await submit(page).click();
    await expect(page.locator(".order-consent-error")).toBeVisible();
    expect(await page.evaluate(() => window.__ym)).toBeUndefined();
    expect(errors).toEqual([]);
  });
});
