import { type APIRequestContext, type Page, expect, test } from "./fixtures";

// Тесты меняют одни и те же globals: параллельно черновик одного попадал бы в публикацию другого.
// Временные работы портфолио — тоже здесь: без страниц мозаики они видны на /portfolio и сбили бы счёт карточек
test.describe.configure({ mode: "serial" });

// Токен из tests/global-setup.ts — свой вход здесь сбивал бы сессии параллельных тестов
const auth = () => ({ headers: { Authorization: `JWT ${process.env.TEST_ADMIN_TOKEN}` } });

const publishedCaseNote = async (request: APIRequestContext) =>
  (await (await request.get("/api/globals/prices", auth())).json()).caseNote as string;

/** Публикация, как «Опубликовать изменения» в админке: заодно убирает черновик, оставленный тестом */
const publishCaseNote = (request: APIRequestContext, caseNote: string) =>
  request.post("/api/globals/prices", { ...auth(), data: { caseNote, _status: "published" } });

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

test("правка без статуса не публикует чужой черновик", async ({ request, isMobile }) => {
  test.skip(isMobile, "достаточно одного прогона");
  const original = await publishedCaseNote(request);
  const prices = async () => await (await request.get("/api/globals/prices?depth=0")).json();
  const before = await prices();

  try {
    // Без черновика правка через API публикуется как раньше
    const changed = `E2E правка ${Date.now()}`;
    const direct = await request.post("/api/globals/prices", {
      ...auth(),
      data: { caseNote: changed },
    });
    expect(direct.ok()).toBe(true);
    expect(await publishedCaseNote(request)).toBe(changed);

    // Соня правит другое поле, и оно висит черновиком
    const drafted = await request.post("/api/globals/prices?draft=true", {
      ...auth(),
      data: { deliveryNote: `E2E черновик ${Date.now()}` },
    });
    expect(drafted.ok()).toBe(true);

    const partial = await request.post("/api/globals/prices", {
      ...auth(),
      data: { caseNote: original },
    });
    expect(partial.status()).toBe(400);
    expect(JSON.stringify(await partial.json())).toContain("неопубликованный черновик");
    // На сайте ни черновика, ни отклонённой правки
    const after = await prices();
    expect(after.deliveryNote).toBe(before.deliveryNote);
    expect(after.caseNote).toBe(changed);
  } finally {
    await request.post("/api/globals/prices", {
      ...auth(),
      data: { caseNote: original, deliveryNote: before.deliveryNote, _status: "published" },
    });
  }
  expect(await prices()).toMatchObject({ caseNote: original, deliveryNote: before.deliveryNote });
});

test("страницу нельзя снять с публикации", async ({ request, isMobile }) => {
  test.skip(isMobile, "достаточно одного прогона");
  // Так отправляет запрос кнопка «Отменить публикацию» в админке
  const response = await request.post("/api/globals/prices", {
    ...auth(),
    data: { _status: "draft" },
  });
  expect(response.status()).toBe(400);
  expect(JSON.stringify(await response.json())).toContain("нельзя снять с публикации");
  const published = await (await request.get("/api/globals/prices?depth=0")).json();
  expect(published._status).toBe("published");
});

test("восстановить можно только опубликованную версию", async ({ request, isMobile }) => {
  test.skip(isMobile, "достаточно одного прогона");
  const original = await publishedCaseNote(request);
  const versions = async (status: string) =>
    (
      await (
        await request.get(
          `/api/globals/prices/versions?depth=0&limit=1&sort=-updatedAt&where[version._status][equals]=${status}`,
          auth(),
        )
      ).json()
    ).docs[0] as { id: string };

  try {
    const saved = await request.post("/api/globals/prices?draft=true", {
      ...auth(),
      data: { caseNote: `E2E версия ${Date.now()}` },
    });
    expect(saved.ok()).toBe(true);
    const draft = await versions("draft");

    // Черновая версия записалась бы прямо в опубликованную страницу
    for (const query of ["", "?draft=true"]) {
      const response = await request.post(
        `/api/globals/prices/versions/${draft.id}${query}`,
        auth(),
      );
      expect(response.status()).toBe(400);
      expect(JSON.stringify(await response.json())).toContain("только опубликованную версию");
    }
    expect((await (await request.get("/api/globals/prices?depth=0")).json()).caseNote).toBe(
      original,
    );

    const published = await versions("published");
    expect((await request.post(`/api/globals/prices/versions/${published.id}`, auth())).ok()).toBe(
      true,
    );
  } finally {
    await publishCaseNote(request, original);
  }
});

test("превью портфолио: части идут одной лентой, после удаления второй остаётся первая", async ({
  page,
  request,
  isMobile,
  baseURL,
}) => {
  test.skip(isMobile, "достаточно одного прогона");
  const url = "/api/globals/portfolio-page?depth=0";
  const original = (await (await request.get(url, auth())).json()) as Record<string, unknown>;
  const work = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0].id;
  const saveDraft = (pages: unknown[]) =>
    request.post("/api/globals/portfolio-page?draft=true", { ...auth(), data: { pages } });

  try {
    expect((await saveDraft([{ works: { slot1: work } }, { works: { slot1: work } }])).ok()).toBe(
      true,
    );
    await page.context().addCookies([
      {
        name: "payload-token",
        value: process.env.TEST_ADMIN_TOKEN ?? "",
        url: baseURL!,
      },
    ]);
    await page.goto("/portfolio?preview");
    await expect(page.locator(".portfolio-page .portfolio-card")).toHaveCount(2);

    // Соня удалила вторую часть; админка сообщает превью об изменении формы
    expect((await saveDraft([{ works: { slot1: work } }])).ok()).toBe(true);
    await page.evaluate(() =>
      window.postMessage({ type: "payload-live-preview" }, window.location.origin),
    );
    await expect(page.locator(".portfolio-page .portfolio-card")).toHaveCount(1);
  } finally {
    const { id: _id, createdAt: _c, updatedAt: _u, globalType: _g, ...data } = original;
    await request.post("/api/globals/portfolio-page", { ...auth(), data });
  }
});

/* «Главная» и «Портфолио»: черновик мозаики из одной работы виден только в превью админки.
   После теста публикуем исходные данные — это же убирает черновик */
const mosaicPages = [
  {
    slug: "home",
    path: "/",
    cards: '[aria-label="Портфолио"] .portfolio-card',
    // Пропущенные ячейки группы Payload берёт из текущих данных — поэтому пустые явно
    draft: (work: number) => ({
      showcase: { slot1: work, slot2: null, slot3: null, slot4: null, slot5: null },
    }),
  },
  {
    slug: "portfolio-page",
    path: "/portfolio",
    cards: ".portfolio-page .portfolio-card",
    draft: (work: number) => ({ pages: [{ works: { slot1: work } }] }),
  },
];

for (const { slug, path, cards, draft } of mosaicPages) {
  test(`черновик ${slug} виден только в превью админки`, async ({ page, request, isMobile }) => {
    test.skip(isMobile, "достаточно одного прогона");
    const url = `/api/globals/${slug}?depth=0`;
    const original = (await (await request.get(url, auth())).json()) as Record<string, unknown>;
    const work = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0].id;

    await page.goto(path);
    const published = await page.locator(cards).count();
    expect(published).toBeGreaterThan(1);

    try {
      const saved = await request.post(`/api/globals/${slug}?draft=true`, {
        ...auth(),
        data: draft(work),
      });
      expect(saved.ok()).toBe(true);

      // Посетитель с ?preview видит опубликованное
      await page.goto(`${path}?preview`);
      await expect(page.locator(cards)).toHaveCount(published);

      await page
        .context()
        .addCookies([
          { name: "payload-token", value: process.env.TEST_ADMIN_TOKEN ?? "", url: page.url() },
        ]);
      await page.reload();
      await expect(page.locator(cards)).toHaveCount(1);
      await page.goto(path);
      await expect(page.locator(cards)).toHaveCount(published);
    } finally {
      const { id: _id, createdAt: _c, updatedAt: _u, globalType: _g, ...data } = original;
      await request.post(`/api/globals/${slug}`, { ...auth(), data });
    }
  });
}

/* Блоки мозаики. Черновик собирает тест, после него публикуем исходные данные — это убирает черновик */
const withPortfolioDraft = async (
  { page, request, baseURL }: { page: Page; request: APIRequestContext; baseURL?: string },
  draft: (works: number[]) => unknown[],
  check: () => Promise<void>,
) => {
  const url = "/api/globals/portfolio-page";
  const original = (await (await request.get(`${url}?depth=0`, auth())).json()) as Record<
    string,
    unknown
  >;
  const { docs } = (await (await request.get("/api/portfolio?limit=5&depth=0")).json()) as {
    docs: { id: number }[];
  };
  try {
    const saved = await request.post(`${url}?draft=true`, {
      ...auth(),
      data: { pages: draft(docs.map((work) => work.id)) },
    });
    expect(saved.ok()).toBe(true);
    await page
      .context()
      .addCookies([
        { name: "payload-token", value: process.env.TEST_ADMIN_TOKEN ?? "", url: baseURL! },
      ]);
    await check();
  } finally {
    const { id: _id, createdAt: _c, updatedAt: _u, globalType: _g, ...data } = original;
    await request.post(url, { ...auth(), data });
  }
};

test("блоки портфолио: пропорции ячеек, отражение и кадр на сайте", async ({
  page,
  request,
  isMobile,
  baseURL,
}) => {
  // Оба прогона сразу затирали бы черновики друг друга
  test.skip(isMobile, "достаточно одного прогона");
  await withPortfolioDraft(
    { page, request, baseURL },
    ([a, b, c, d]) => [
      {
        blocks: [
          { tiles: { layout: "squares", slot1: a, crop1: { x: 10, y: 20, zoom: 2 }, slot2: b } },
          { tiles: { layout: "landscape-portrait", mirrored: true, slot1: c, slot2: d } },
        ],
      },
    ],
    async () => {
      await page.goto("/portfolio?preview");
      const tiles = page.locator(".portfolio-page .portfolio-card");
      await expect(tiles).toHaveCount(4);
      const box = async (index: number) => (await tiles.nth(index).boundingBox())!;
      const [square, , landscape, portrait] = [await box(0), 0, await box(2), await box(3)];
      expect(square.width / square.height).toBeCloseTo(1, 1);
      expect(landscape.width / landscape.height).toBeCloseTo(4 / 3, 1);
      expect(portrait.width / portrait.height).toBeCloseTo(2 / 3, 1);
      // Отражён: горизонтальная ячейка справа
      expect(landscape.x).toBeGreaterThan(portrait.x);

      await expect(tiles.nth(0).locator("img")).toHaveCSS("object-position", "10% 20%");
      await expect(tiles.nth(0).locator("img")).toHaveCSS("scale", "2");
      await expect(tiles.nth(1).locator("img")).toHaveCSS("object-position", "50% 50%");
    },
  );
});

test("лента портфолио: видны все блоки, фото нижних грузятся при прокрутке", async ({
  page,
  request,
  isMobile,
  baseURL,
}) => {
  test.skip(isMobile, "достаточно одного прогона");
  await withPortfolioDraft(
    { page, request, baseURL },
    // Ячейки во всю ширину: до последнего блока несколько экранов. Работы повторяются, но у первого
    // и последнего блока они разные, иначе фото последнего взялось бы из кеша
    ([a, b]) => [
      { blocks: Array.from({ length: 6 }, () => ({ tiles: { layout: "wide", slot1: a } })) },
      { blocks: [...Array(5).fill(a), b].map((slot1) => ({ tiles: { layout: "wide", slot1 } })) },
    ],
    async () => {
      await page.goto("/portfolio?preview");
      const photos = page.locator(".portfolio-page .portfolio-card img");
      await expect(photos).toHaveCount(12);
      const loading = await photos.evaluateAll((images) =>
        images.map((image) => image.getAttribute("loading")),
      );
      expect(loading).toEqual([...Array(2).fill("eager"), ...Array(10).fill("lazy")]);

      const loaded = () =>
        photos.last().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
      await expect
        .poll(() => photos.first().evaluate((img: HTMLImageElement) => img.complete))
        .toBe(true);
      expect(await loaded()).toBe(false);
      await photos.last().scrollIntoViewIfNeeded();
      await expect.poll(loaded).toBe(true);
    },
  );
});

test("админка: раскладка, кадр, перестановка и запрет повторов в портфолио", async ({
  page,
  request,
  isMobile,
  baseURL,
}) => {
  test.skip(isMobile, "админка — на компьютере");
  await withPortfolioDraft(
    { page, request, baseURL },
    ([a, b, c]) => [
      { blocks: [{ tiles: { layout: "squares", slot1: a, slot2: b, slot3: c } }] },
      { blocks: [{ tiles: { layout: "wide" } }] },
    ],
    async () => {
      await page.goto("/admin/globals/portfolio-page");
      const blocks = page.locator(".mosaic-field");
      const first = blocks.nth(0);
      const cell = (number: number) =>
        first.getByRole("button", { name: new RegExp(`^Ячейка ${number}: `) });
      await expect(first.locator("img")).toHaveCount(3);
      const name = async (number: number) => (await cell(number).getAttribute("aria-label"))!;
      const title = async (number: number) => (await name(number)).replace(/^Ячейка \d: /, "");
      const [one, two] = [await title(1), await title(2)];

      // Работы меняются местами перетаскиванием
      await cell(1).dragTo(cell(2));
      await expect(cell(1)).toHaveAccessibleName(`Ячейка 1: ${two}`);
      await expect(cell(2)).toHaveAccessibleName(`Ячейка 2: ${one}`);

      // Кадр: сдвиг и масштаб попадают в превью ячейки
      await first.getByRole("button", { name: "Кадр ячейки 1" }).click();
      const editor = page.locator(".crop-editor");
      await editor.getByRole("slider").fill("2");
      const frame = (await editor.locator(".crop-editor-frame").boundingBox())!;
      await page.mouse.move(frame.x + frame.width / 2, frame.y + frame.height / 2);
      await page.mouse.down();
      await page.mouse.move(frame.x + frame.width / 2 + 2000, frame.y + frame.height / 2);
      await page.mouse.up();
      await editor.getByRole("button", { name: "Готово" }).click();
      await expect(editor).toHaveCount(0);
      await expect(first.locator("img").first()).toHaveCSS("scale", "2");
      await expect(first.locator("img").first()).toHaveCSS("object-position", /^0% /);

      // Занятая работа недоступна в другой части ленты, свободная выбирается
      await blocks.nth(1).getByRole("button", { name: "Ячейка 1: выбрать работу" }).click();
      const options = page.locator(".work-picker-option");
      await expect(options.filter({ hasText: "Уже в части 1" })).toHaveCount(3);
      await expect(options.filter({ hasText: "Уже в части 1" }).first()).toBeDisabled();
      await page.locator(".work-picker-option:enabled").first().click();
      await expect(blocks.nth(1).locator("img")).toHaveCount(1);

      // Меньше ячеек, чем работ: сначала вопрос
      await first.getByRole("radio", { name: "Две горизонтальные" }).click();
      await page.getByRole("button", { name: "Сменить", exact: true }).click();
      await expect(first.locator("img")).toHaveCount(2);
      await expect(first.getByRole("radio", { name: "Две горизонтальные" })).toBeChecked();

      // Автосохранение донесло блоки до черновика
      await expect
        .poll(async () => {
          const response = await request.get(
            "/api/globals/portfolio-page?draft=true&depth=0",
            auth(),
          );
          const { pages } = await response.json();
          return [pages[0].blocks[0].tiles.layout, typeof pages[1].blocks[0].tiles.slot1];
        })
        .toEqual(["landscapes", "number"]);
    },
  );
});

test("Live Preview в админке: правка «Цен» и откат к опубликованному", async ({
  page,
  request,
  isMobile,
  baseURL,
}) => {
  test.skip(isMobile, "админка — на компьютере");
  const original = await publishedCaseNote(request);
  const draft = `E2E превью ${Date.now()}`;

  try {
    await page.context().addCookies([
      {
        name: "payload-token",
        value: process.env.TEST_ADMIN_TOKEN ?? "",
        url: baseURL!,
      },
    ]);
    await page.goto("/admin/globals/prices");
    // Payload запоминает в настройках пользователя, открыто ли превью: открываем, только если закрыто.
    // До гидрации админки клик может не сработать — повторяем, пока превью не откроется
    const open = page.getByRole("button", { name: "Предпросмотр", exact: true });
    const close = page.getByRole("button", { name: "Выйти из режима прямого просмотра" });
    await expect(async () => {
      if (await open.isVisible()) await open.click();
      await expect(close).toBeVisible({ timeout: 2000 });
    }).toPass();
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

test("админка не обращается к чужим сервисам", async ({ page, isMobile, baseURL }) => {
  test.skip(isMobile, "админка — на компьютере");
  const foreign: string[] = [];
  page.on("request", (request) => {
    const { protocol, origin } = new URL(request.url());
    if (protocol.startsWith("http") && origin !== baseURL) foreign.push(request.url());
  });
  await page
    .context()
    .addCookies([
      { name: "payload-token", value: process.env.TEST_ADMIN_TOKEN ?? "", url: baseURL! },
    ]);
  for (const path of ["/admin", "/admin/collections/portfolio", "/admin/globals/prices"]) {
    await page.goto(path);
    // Аватарка рисуется после входа в браузере
    await expect(page.locator(".graphic-account, .gravatar-account").first()).toBeVisible();
  }
  expect(foreign).toEqual([]);
});

test("контент недоступен для изменения без входа", async ({ request }) => {
  expect(
    (await request.post("/api/globals/prices", { data: { caseNote: "взлом" } })).status(),
  ).toBe(403);
  expect((await request.post("/api/portfolio", { data: { title: "взлом" } })).status()).toBe(403);
});

/** Отдельный пользователь с ролью «Художник»: у тестового админа прав больше */
async function createArtist(request: APIRequestContext) {
  const email = `e2e-artist-${Date.now()}-${test.info().workerIndex}@chehole.test`;
  const password = `E2e-${Date.now()}-artist`;
  const created = await request.post("/api/users", {
    ...auth(),
    data: { email, password, role: "artist" },
  });
  expect(created.ok()).toBe(true);
  const id = (await created.json()).doc.id as number;
  const login = await request.post("/api/users/login", { data: { email, password } });
  expect(login.ok()).toBe(true);
  return { id, token: (await login.json()).token as string };
}

async function createWork(request: APIRequestContext, title: string) {
  const sample = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0];
  const response = await request.post("/api/portfolio", {
    ...auth(),
    // Дата в прошлом: параллельные тесты берут последнюю созданную работу (?limit=1), а эту мы удалим
    data: { title, type: "другое", photo: sample.photo, createdAt: "2000-01-01T00:00:00.000Z" },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()).doc.id as number;
}

test("художник удаляет несколько работ из списка, отзыв остаётся без работы", async ({
  page,
  request,
  isMobile,
  baseURL,
}) => {
  test.skip(isMobile, "админка — на компьютере");
  const mark = `E2E удаление ${Date.now()}`;
  const artist = await createArtist(request);
  const ids: number[] = [];
  let review: number | undefined;
  try {
    for (const n of [1, 2]) ids.push(await createWork(request, `${mark} ${n}`));
    const created = await request.post("/api/reviews", {
      ...auth(),
      data: { name: mark, text: "тест", score: 5, published: false, work: ids[0] },
    });
    expect(created.ok()).toBe(true);
    review = (await created.json()).doc.id as number;

    await page
      .context()
      .addCookies([{ name: "payload-token", value: artist.token, url: baseURL! }]);
    await page.goto(`/admin/collections/portfolio?search=${encodeURIComponent(mark)}`);
    const rows = page.getByRole("row", { name: new RegExp(mark) });
    await expect(rows).toHaveCount(2);
    // До гидрации админки клик может не сработать — повторяем
    const remove = page.getByRole("button", { name: "Удалить", exact: true });
    await expect(async () => {
      for (const row of await rows.all()) await row.getByRole("checkbox").check({ timeout: 1000 });
      await expect(remove).toBeVisible({ timeout: 2000 });
    }).toPass();
    await remove.click();
    await page.getByRole("dialog").getByRole("button", { name: "Подтвердить" }).click();
    await expect(rows).toHaveCount(0);

    for (const id of ids) {
      expect((await request.get(`/api/portfolio/${id}`, auth())).status()).toBe(404);
    }
    const left = await request.get(`/api/reviews/${review}?depth=0`, auth());
    expect((await left.json()).work ?? null).toBeNull();
  } finally {
    if (review) await request.delete(`/api/reviews/${review}`, auth());
    for (const id of ids) await request.delete(`/api/portfolio/${id}`, auth());
    await request.delete(`/api/users/${artist.id}`, auth());
  }
});

test("работа для отзыва выбирается по фото и названию", async ({
  page,
  request,
  isMobile,
  baseURL,
}) => {
  test.skip(isMobile, "админка — на компьютере");
  const title = `E2E работа ${Date.now()}`;
  const name = `E2E отзыв ${Date.now()}`;
  const work = await createWork(request, title);
  try {
    await page
      .context()
      .addCookies([{ name: "payload-token", value: process.env.TEST_ADMIN_TOKEN!, url: baseURL! }]);
    await page.goto("/admin/collections/reviews/create");
    const option = page.getByRole("dialog").getByRole("button", { name: title });
    await expect(async () => {
      await page.getByRole("button", { name: "Выбрать работу" }).click({ timeout: 1000 });
      await expect(option).toBeVisible({ timeout: 2000 });
    }).toPass();
    await expect(option.locator("img")).toBeVisible();
    await option.click();

    const current = page.getByRole("button", { name: `${title}. Заменить работу` });
    await expect(current).toContainText(title);
    await expect(current.locator("img")).toBeVisible();

    await page.getByLabel("Имя клиента").fill(name);
    await page.getByLabel("Текст отзыва").fill("тест");
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect(page).toHaveURL(/\/reviews\/\d+/);
    const id = page.url().match(/reviews\/(\d+)/)![1];
    const saved = async () =>
      (await (await request.get(`/api/reviews/${id}?depth=0`, auth())).json()).work ?? null;
    expect(await saved()).toBe(work);

    // Работа видна и после перезагрузки, и её можно убрать
    await page.reload();
    await expect(current.locator("img")).toBeVisible();
    await expect(async () => {
      await page.getByRole("button", { name: "Убрать" }).click({ timeout: 1000 });
      await expect(current).toHaveCount(0, { timeout: 1000 });
    }).toPass();
    await page.getByRole("button", { name: "Сохранить", exact: true }).click();
    await expect.poll(saved).toBeNull();
  } finally {
    const found = await request.get(
      `/api/reviews?where[name][equals]=${encodeURIComponent(name)}&depth=0`,
      auth(),
    );
    for (const { id } of (await found.json()).docs) {
      await request.delete(`/api/reviews/${id}`, auth());
    }
    await request.delete(`/api/portfolio/${work}`, auth());
  }
});

test("«Стартовые лайки» не показаны при создании работы, но есть при правке", async ({
  page,
  request,
  isMobile,
  baseURL,
}) => {
  test.skip(isMobile, "админка — на компьютере");
  const work = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0].id;
  await page
    .context()
    .addCookies([{ name: "payload-token", value: process.env.TEST_ADMIN_TOKEN!, url: baseURL! }]);
  await page.goto(`/admin/collections/portfolio/${work}`);
  await expect(page.getByLabel("Стартовые лайки")).toBeVisible();
  await page.goto("/admin/collections/portfolio/create");
  await expect(page.getByLabel("Название")).toBeVisible();
  await expect(page.getByLabel("Стартовые лайки")).toHaveCount(0);
});
