/* Согласие на аналитику. Счётчик — подставной (tests/fixtures.ts, fakeMetrika), в Яндекс ничего не уходит.
   Нужен dev-сервер с NEXT_PUBLIC_YM_ID: Playwright задаёт его своему серверу сам (playwright.config.ts),
   вручную — `pnpm dev:test` */
import type { Locator, Page } from "@playwright/test";
import { ANALYTICS_CONSENT_VERSION } from "../src/lib/analyticsConsent";
import { expect, fakeMetrika, requireCounter, test } from "./fixtures";

// Посетитель ещё не отвечал
test.use({ analyticsAnswer: null });
test.beforeAll(({ browser }) => requireCounter(browser));

const COUNTER = Number(process.env.NEXT_PUBLIC_YM_ID);
const banner = (page: Page) => page.getByRole("region", { name: "Согласие на аналитику" });
const accept = (page: Page) => banner(page).getByRole("button", { name: "Принять" });
const decline = (page: Page) => banner(page).getByRole("button", { name: "Отказаться" });
const settings = (page: Page) =>
  page.getByRole("contentinfo").getByRole("button", { name: "Настройки cookie" });

/** Адреса из вызовов ym(id, "hit", …) с этой загрузки страницы */
const views = (page: Page) =>
  page.evaluate(() =>
    (window.__ym ?? [])
      .filter((call) => call[1] === "hit")
      .map((call) => new URL(String(call[2])).pathname),
  );

/** Всё, что Метрика оставила в браузере */
const traces = async (page: Page) => [
  ...(await page.context().cookies()).map(({ name }) => name).filter((n) => n.startsWith("_ym")),
  ...(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("_ym")))),
];

const box = async (locator: Locator) => (await locator.boundingBox())!;

test("до ответа нет запросов к Яндексу; баннер внизу, кнопки равные, есть ссылка", async ({
  page,
}) => {
  const requests = await fakeMetrika(page);
  await page.goto("/");

  await expect(banner(page)).toBeVisible();
  await expect(banner(page).getByRole("link", { name: "Подробнее" })).toHaveAttribute(
    "href",
    "/cookies",
  );
  const yes = await box(accept(page));
  const no = await box(decline(page));
  expect([Math.round(no.width), no.height]).toEqual([Math.round(yes.width), yes.height]);
  // Не модальная: страница под ней работает
  await page.locator(".gl-piece").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(requests).toEqual([]);
});

test("«Принять» загружает счётчик; ответ с датой и версией, после перезагрузки не спрашиваем", async ({
  page,
}) => {
  const requests = await fakeMetrika(page);
  await page.goto("/prices");
  await accept(page).click();

  await expect(banner(page)).toBeHidden();
  await expect.poll(() => views(page)).toEqual(["/prices"]);
  expect(requests).toEqual(["https://mc.yandex.ru/metrika/tag.js"]);
  const init = await page.evaluate(() => window.__ym!.find((call) => call[1] === "init"));
  expect(init).toEqual([COUNTER, "init", expect.objectContaining({ defer: true })]);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("analytics-consent")!));
  expect(stored).toEqual({
    answer: "accepted",
    version: ANALYTICS_CONSENT_VERSION,
    date: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
  });

  await page.reload();
  await expect.poll(() => views(page)).toEqual(["/prices"]);
  await expect(banner(page)).toBeHidden();
});

test("«Отказаться»: счётчика нет ни сразу, ни после перезагрузки", async ({ page }) => {
  const requests = await fakeMetrika(page);
  await page.goto("/");
  await decline(page).click();
  await expect(banner(page)).toBeHidden();

  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(settings(page)).toBeVisible();
  await expect(banner(page)).toBeHidden();
  expect(requests).toEqual([]);
});

test("ответ на прошлую версию текста — спрашиваем снова, до ответа счётчика нет", async ({
  page,
}) => {
  const requests = await fakeMetrika(page);
  await page.addInitScript(
    (version) =>
      localStorage.setItem(
        "analytics-consent",
        JSON.stringify({ answer: "accepted", date: "2026-01-01T00:00:00.000Z", version }),
      ),
    ANALYTICS_CONSENT_VERSION - 1,
  );
  await page.goto("/");
  await expect(banner(page)).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(requests).toEqual([]);
});

test("«Настройки cookie»: отказ после согласия удаляет _ym*, дальше счётчика нет", async ({
  page,
}) => {
  const requests = await fakeMetrika(page);
  await page.goto("/");
  await accept(page).click();
  await expect.poll(() => traces(page)).toEqual(["_ym_uid", "_ym_uid"]);

  await settings(page).click();
  await expect(banner(page)).toBeFocused();
  await decline(page).click();
  await expect(banner(page)).toBeHidden();
  await expect(settings(page)).toBeFocused();
  expect(await traces(page)).toEqual([]);

  // Уже загруженный код выключен флагом, переходы не отправляются
  expect(await page.evaluate((id) => Reflect.get(window, `disableYaCounter${id}`), COUNTER)).toBe(
    true,
  );
  await page.getByRole("contentinfo").getByRole("link", { name: "Политика" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  expect(await views(page)).toEqual(["/"]);

  requests.length = 0;
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(banner(page)).toBeHidden();
  expect(requests).toEqual([]);

  // Передумать можно и обратно
  await settings(page).click();
  await accept(page).click();
  await expect.poll(() => views(page)).toEqual(["/privacy"]);
});

test("переходы внутри сайта — просмотры, первый не задваивается", async ({ page }) => {
  await fakeMetrika(page);
  await page.goto("/");
  await accept(page).click();
  await expect.poll(() => views(page)).toEqual(["/"]);

  const link = page.getByRole("contentinfo").getByRole("link", { name: "Политика" });
  await link.click();
  await expect.poll(() => views(page)).toEqual(["/", "/privacy"]);
  await page.goBack();
  await expect.poll(() => views(page)).toEqual(["/", "/privacy", "/"]);
});

test("в конструкторе на телефоне баннер над панелью инструментов и не закрывает холст", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "панель инструментов только на телефоне");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  const plate = await box(banner(page));
  const toolbar = await box(page.locator(".constructor-toolbar"));
  const preview = await box(page.locator(".constructor-preview"));
  expect(plate.y + plate.height).toBeLessThanOrEqual(toolbar.y);
  expect(preview.y + preview.height).toBeLessThanOrEqual(plate.y);
  // Холсту осталось место
  expect(preview.height).toBeGreaterThan(250);
});

test("на телефоне кнопки баннера не ниже 44px", async ({ page, isMobile }) => {
  test.skip(!isMobile, "палец только на телефоне");
  await page.goto("/");
  expect((await box(accept(page))).height).toBeGreaterThanOrEqual(44);
  expect((await box(decline(page))).height).toBeGreaterThanOrEqual(44);
});

for (const [width, height] of [
  [360, 640],
  [320, 568],
]) {
  test(`конструктор ${width}px с баннером: подсказка пустого холста не выходит за чехол`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "узкий экран");
    await page.setViewportSize({ width, height });
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    await expect(banner(page)).toBeVisible();
    // Повторяем целиком: холст подгоняется под баннер уже после того, как тот появился
    await expect(async () => {
      const phone = await box(page.locator(".case-empty-hit"));
      for (const part of await page.locator(".preview-empty > *:visible").all()) {
        const inner = (await part.boundingBox({ timeout: 1000 }))!;
        expect(inner.x).toBeGreaterThanOrEqual(phone.x);
        expect(inner.x + inner.width).toBeLessThanOrEqual(phone.x + phone.width);
        expect(inner.y).toBeGreaterThanOrEqual(phone.y);
        expect(inner.y + inner.height).toBeLessThanOrEqual(phone.y + phone.height);
      }
    }).toPass({ timeout: 10_000 });
    // Картинку всё ещё есть чем добавить
    await expect(page.locator(".preview-empty svg")).toBeVisible();
  });
}
