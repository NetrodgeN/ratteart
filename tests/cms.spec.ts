import { type APIRequestContext, expect, test } from "./fixtures";

// Тесты меняют один и тот же global «Цены»: параллельно черновик одного попадал бы в публикацию другого
test.describe.configure({ mode: "serial" });

// Токен из tests/global-setup.ts — свой вход здесь сбивал бы сессии параллельных тестов
const auth = () => ({ headers: { Authorization: `JWT ${process.env.TEST_ADMIN_TOKEN}` } });

const publishedCaseNote = async (request: APIRequestContext) =>
  (await (await request.get("/api/globals/prices", auth())).json()).caseNote as string;

/** Публикация без _status — так же, как правка через API (src/globals/publishByDefault.ts).
    Заодно убирает черновик, оставленный тестом */
const publishCaseNote = (request: APIRequestContext, caseNote: string) =>
  request.post("/api/globals/prices", { ...auth(), data: { caseNote } });

test("правка в админке сразу видна на сайте", async ({ page, request, isMobile }) => {
  // Меняет общие данные (global «Цены») — запускаем в одном проекте, чтобы desktop и mobile не мешали друг другу
  test.skip(isMobile, "достаточно одного прогона");

  const original = await publishedCaseNote(request);
  const changed = `Проверка CMS ${Date.now()}`;

  try {
    // Сначала страница со старым значением — проверяем, что после правки она именно обновилась
    await page.goto("/prices");
    await expect(page.getByText(original)).toBeVisible();

    expect((await publishCaseNote(request, changed)).ok()).toBe(true);
    await page.reload();
    await expect(page.getByText(changed)).toBeVisible();
  } finally {
    await publishCaseNote(request, original);
  }
});

test("черновик «Цен» виден только в превью админки", async ({ page, request, isMobile }) => {
  test.skip(isMobile, "достаточно одного прогона");
  const original = await publishedCaseNote(request);
  const draft = `E2E черновик ${Date.now()}`;

  try {
    const saved = await request.post("/api/globals/prices?draft=true", {
      ...auth(),
      data: { caseNote: draft },
    });
    expect(saved.ok()).toBe(true);

    // Посетитель: ни на сайте, ни через API, ни с ?preview в адресе
    expect((await (await request.get("/api/globals/prices?draft=true")).json()).caseNote).toBe(
      original,
    );
    await page.goto("/prices?preview");
    await expect(page.getByText(original)).toBeVisible();
    await expect(page.getByText(draft)).toHaveCount(0);

    // Вошедший в админку видит черновик в превью, а обычная страница остаётся опубликованной
    await page
      .context()
      .addCookies([
        { name: "payload-token", value: process.env.TEST_ADMIN_TOKEN ?? "", url: page.url() },
      ]);
    await page.reload();
    await expect(page.getByText(draft)).toBeVisible();
    await page.goto("/prices");
    await expect(page.getByText(original)).toBeVisible();
  } finally {
    await publishCaseNote(request, original);
  }
  expect(await publishedCaseNote(request)).toBe(original);
});

test("Live Preview в админке: правка «Цен» и откат к опубликованному", async ({
  page,
  request,
  isMobile,
}) => {
  test.skip(isMobile, "админка — на компьютере");
  const original = await publishedCaseNote(request);
  const draft = `E2E превью ${Date.now()}`;

  try {
    await page.context().addCookies([
      {
        name: "payload-token",
        value: process.env.TEST_ADMIN_TOKEN ?? "",
        url: "http://localhost:8443",
      },
    ]);
    await page.goto("/admin/globals/prices");
    // Payload запоминает в настройках пользователя, открыто ли превью: открываем, только если закрыто
    const toggler = page.getByRole("button", { name: /прямой просмотр|прямого просмотра/i });
    await expect(toggler).toBeVisible();
    if ((await toggler.getAttribute("aria-label")) === "Прямой просмотр") await toggler.click();
    const preview = page.frameLocator("iframe").first();
    await expect(preview.getByText(original)).toBeVisible();

    await page.getByRole("button", { name: "Цены по уровням" }).click();
    await page.getByLabel("Чехол — текст под работами").fill(draft);
    // Автосохранение черновика → RefreshRouteOnSave перечитывает страницу во фрейме
    await expect(preview.getByText(draft)).toBeVisible({ timeout: 15_000 });
    // На сайт черновик не попал
    expect(await publishedCaseNote(request)).toBe(original);

    // Черновик можно выбросить: всё возвращается к опубликованному — и поле, и превью
    await page.reload();
    await expect(page.locator(".status")).toContainText("Изменено");
    await page.getByRole("button", { name: "Вернуться к опубликованному" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Подтвердить" }).click();
    await page.getByRole("button", { name: "Цены по уровням" }).click();
    await expect(page.getByLabel("Чехол — текст под работами")).toHaveValue(original);
    await expect(preview.getByText(original)).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".status")).toContainText("Опубликовано");
  } finally {
    await publishCaseNote(request, original);
  }
});

test("контент недоступен для изменения без входа", async ({ request }) => {
  expect(
    (await request.post("/api/globals/prices", { data: { caseNote: "взлом" } })).status(),
  ).toBe(403);
  expect((await request.post("/api/portfolio", { data: { title: "взлом" } })).status()).toBe(403);
});
