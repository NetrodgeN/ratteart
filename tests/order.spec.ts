import { type APIRequestContext, expect, type Page, test, prepareAnalytics } from "./fixtures";

// 1×1 красный пиксель — картинка «клиента» в макете
const PIXEL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

const design = {
  phone: { width: 71.5, height: 147.6, radius: 10, frame: 3 },
  camera: { shape: "square", x: 6, y: 6, width: 30, height: 30, radius: 8 },
  layers: [
    {
      id: "l1",
      name: "dot",
      src: PIXEL,
      naturalWidth: 1,
      naturalHeight: 1,
      cx: 35,
      cy: 70,
      width: 40,
      height: 40,
      rotation: 0,
      flipX: false,
    },
  ],
};

/** Токен тестового админа: вход один на все тесты в tests/global-setup.ts — параллельные входы сбивают сессии */
const adminToken = () => process.env.TEST_ADMIN_TOKEN!;

async function findOrder(request: APIRequestContext, token: string, name: string) {
  const response = await request.get(
    `/api/orders?where[name][equals]=${encodeURIComponent(name)}&depth=1`,
    {
      headers: { Authorization: `JWT ${token}` },
    },
  );
  return (await response.json()).docs[0];
}

async function fillForm(page: Page, name: string) {
  await page.getByLabel("Как тебя зовут?").fill(name);
  await page.getByLabel("Твоя почта").fill("e2e@example.com");
  await page.getByLabel("Твой Telegram").fill("@e2e_client");
  await page.getByLabel("Модель телефона").fill("iPhone 16");
  await page.getByLabel("Уровень сложности").selectOption("medium");
  await page.getByLabel("Твоя идея").fill("Тестовый заказ из Playwright");
}

test("заявка с макетом из конструктора попадает в админку", async ({
  page,
  request,
  playwright,
  baseURL,
}, testInfo) => {
  const name = `E2E ${testInfo.project.name} ${Date.now()}`;
  await page.goto("/order");
  await page.evaluate(
    (value) => localStorage.setItem("constructor-order-design", JSON.stringify(value)),
    design,
  );
  await page.reload();
  await expect(page.getByText("Макет из конструктора")).toBeVisible();

  await fillForm(page, name);
  await page.getByLabel(/Я согласен\(на\) на обработку/).check();
  await page.getByRole("button", { name: "Отправить Соне" }).click();
  await expect(page.getByRole("heading", { name: "Заявка отправлена!" })).toBeVisible();

  // Макет после отправки убран из браузера
  expect(await page.evaluate(() => localStorage.getItem("constructor-order-design"))).toBeNull();

  const token = adminToken();
  const order = await findOrder(request, token, name);
  expect(order).toMatchObject({
    status: "new",
    email: "e2e@example.com",
    telegram: "e2e_client",
    phoneModel: "iPhone 16",
    level: "medium",
  });

  // Номер на экране — номер заказа в админке; с ним клиент пишет Соне в Telegram
  await expect(page.locator(".order-handoff-tag")).toContainText(`№${order.id}`);
  const telegram = page.getByRole("link", { name: "Написать мне в Telegram" });
  await expect(telegram).toHaveAttribute("target", "_blank");
  const href = new URL((await telegram.getAttribute("href"))!);
  expect(href.origin + href.pathname).toBe("https://t.me/Sopunka");
  expect(href.searchParams.get("text")).toContain(`№${order.id}`);
  // Через 2 секунды сайт сам открывает ту же личку с номером заказа
  await expect
    .poll(() => page.evaluate(() => (window as { __telegramOpened?: string }).__telegramOpened))
    .toBe(href.toString());
  expect(order.consentAt).toBeTruthy();
  expect(order.preview?.mimeType).toBe("image/png");
  expect(order.sources).toHaveLength(1);
  // Картинки в JSON макета заменены ссылками на файлы
  expect(order.design.layers[0].src).toBe("source:0");

  // Файлы заказов не видны без входа в админку (новый контекст — без cookie после логина)
  const anonymous = await playwright.request.newContext({ baseURL });
  expect((await anonymous.get(order.preview.url)).status()).toBe(403);
  await anonymous.dispose();

  // Убираем за собой
  const auth = { headers: { Authorization: `JWT ${token}` } };
  await request.delete(`/api/orders/${order.id}`, auth);
  for (const file of [order.preview, ...order.sources])
    await request.delete(`/api/order-files/${file.id}`, auth);
});

test("без согласия заявка не отправляется", async ({ page, request }, testInfo) => {
  const name = `E2E no-consent ${testInfo.project.name} ${Date.now()}`;
  await page.goto("/order");
  await fillForm(page, name);
  const consent = page.getByLabel(/Я согласен\(на\) на обработку/);
  // До отправки поле не объявляется неверным, хотя оно required и пустое
  await expect(consent).toHaveAttribute("aria-invalid", "false");
  await page.getByRole("button", { name: "Отправить Соне" }).click();

  await expect(page.getByRole("heading", { name: "Какой чехол нарисовать?" })).toBeVisible();
  // Ошибка видна текстом, а не только цветом обводки
  await expect(page.getByText("Поставь галочку согласия")).toBeVisible();
  await expect(consent).toHaveAttribute("aria-invalid", "true");
  await expect(consent).toBeFocused();
  expect(await findOrder(request, adminToken(), name)).toBeUndefined();
});

// Формат почты проверяется ещё в форме, до загрузки картинок на сервер (тот же EMAIL_PATTERN, что в Server Action)
test("заявка с опечаткой в почте не отправляется", async ({ page, request }, testInfo) => {
  const name = `E2E bad-email ${testInfo.project.name} ${Date.now()}`;
  await page.goto("/order");
  await fillForm(page, name);
  const email = page.getByLabel("Твоя почта");
  await email.fill("e2e@example");
  await page.getByLabel(/Я согласен\(на\) на обработку/).check();
  await page.getByRole("button", { name: "Отправить Соне" }).click();

  await expect(page.getByText("Похоже, в почте опечатка")).toBeVisible();
  await expect(email).toBeFocused();
  // Введённое не пропало
  await expect(page.getByLabel("Как тебя зовут?")).toHaveValue(name);
  expect(await findOrder(request, adminToken(), name)).toBeUndefined();
});

test("заказы недоступны без входа", async ({ request }) => {
  const response = await request.get("/api/orders");
  expect(response.status()).toBe(403);
});

/* --- Референсы и черновик формы --- */

const WORKS = [
  "public/portfolio/work-01.jpg",
  "public/portfolio/work-02.jpg",
  "public/portfolio/work-03.jpg",
];

const references = (page: Page) => page.locator(".order-references");
const attach = (page: Page, files: string | string[]) =>
  references(page).locator("input[type=file]").setInputFiles(files);

/** Сколько референсов лежит в IndexedDB браузера */
const storedReferences = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open("che-hole");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const count = open.result.transaction("references").objectStore("references").count();
          count.onsuccess = () => {
            open.result.close();
            resolve(count.result);
          };
        };
      }),
  );

async function submit(page: Page) {
  await page.getByLabel(/Я согласен\(на\) на обработку/).check();
  await page.getByRole("button", { name: "Отправить Соне" }).click();
  await expect(page.getByRole("heading", { name: "Заявка отправлена!" })).toBeVisible();
}

type OrderDoc = {
  id: number;
  preview?: { id: number } | null;
  sources?: { id: number }[] | null;
  references?: { id: number; url: string }[] | null;
};

async function removeOrder(request: APIRequestContext, name: string) {
  const auth = { headers: { Authorization: `JWT ${adminToken()}` } };
  const order: OrderDoc | undefined = await findOrder(request, adminToken(), name);
  if (!order) return;
  await request.delete(`/api/orders/${order.id}`, auth);
  for (const file of [order.preview, ...(order.sources ?? []), ...(order.references ?? [])]) {
    if (file) await request.delete(`/api/order-files/${file.id}`, auth);
  }
}

test("заявка без макета с двумя референсами: они в заказе отдельно и закрыты без входа", async ({
  page,
  request,
  playwright,
  baseURL,
}, testInfo) => {
  const name = `E2E refs ${testInfo.project.name} ${Date.now()}`;
  try {
    await page.goto("/order");
    await attach(page, WORKS.slice(0, 2));
    await expect(references(page).getByRole("listitem")).toHaveCount(2);
    await fillForm(page, name);
    await submit(page);

    const order = await findOrder(request, adminToken(), name);
    expect(order.references).toHaveLength(2);
    expect(order.preview ?? null).toBeNull();
    expect(order.sources ?? []).toHaveLength(0);

    const anonymous = await playwright.request.newContext({ baseURL });
    expect((await anonymous.get(order.references[0].url)).status()).toBe(403);
    await anonymous.dispose();
  } finally {
    await removeOrder(request, name);
  }
});

/** Референс из IndexedDB браузера (base64): ровно эти байты уходят с заявкой */
const storedReference = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const open = indexedDB.open("che-hole");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction("references").objectStore("references").getAll();
          all.onsuccess = () => {
            open.result.close();
            const reader = new FileReader();
            // readAsDataURL всегда даёт строку «data:<тип>;base64,<данные>»
            reader.onload = () => resolve((reader.result as string).split(",")[1]);
            reader.readAsDataURL((all.result[0] as { blob: Blob }).blob);
          };
        };
      }),
  );

/** Насколько картинки различаются: обе ужимаются до 8×8, средняя разница каналов 0–255.
    Побайтово сравнить нельзя: WebP Payload перекодирует через sharp */
const imageDistances = (page: Page, sent: string[], saved: string[]) =>
  page.evaluate(
    async ([sent, saved]) => {
      const pixels = async (base64: string) => {
        const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
        const canvas = new OffscreenCanvas(8, 8);
        const context = canvas.getContext("2d")!;
        context.drawImage(await createImageBitmap(new Blob([bytes])), 0, 0, 8, 8);
        return context.getImageData(0, 0, 8, 8).data;
      };
      const a = await Promise.all(sent.map(pixels));
      const b = await Promise.all(saved.map(pixels));
      return a.map((x) =>
        b.map((y) => x.reduce((sum, value, i) => sum + Math.abs(value - y[i]), 0) / x.length),
      );
    },
    [sent, saved] as const,
  );

// Все клиенты шлют референс с одним и тем же именем («reference-1»). Раньше Payload выбирал свободное имя
// без блокировки и писал файл на диск до записи в базу: параллельная заявка падала или затирала чужой файл
test("одновременные заявки: каждая сохраняется со своей картинкой", async ({
  browser,
  page,
  request,
}, testInfo) => {
  const sources = ["work-01", "work-02", "work-03", "work-04"];
  const stamp = Date.now();
  const clients = await Promise.all(
    sources.map(async (source) => {
      const context = await browser.newContext();
      await prepareAnalytics(context);
      // После заявки сайт открывает Telegram — в тесте туда не ходим
      await context.route("https://t.me/**", (route) => route.abort());
      const client = await context.newPage();
      const name = `E2E parallel ${testInfo.project.name} ${source} ${stamp}`;
      await client.goto("/order");
      await attach(client, `public/portfolio/${source}.jpg`);
      await expect(references(client).getByRole("listitem")).toHaveCount(1);
      await fillForm(client, name);
      await client.getByLabel(/Я согласен\(на\) на обработку/).check();
      return { context, page: client, name, sent: await storedReference(client) };
    }),
  );
  try {
    await Promise.all(
      clients.map((client) => client.page.getByRole("button", { name: "Отправить Соне" }).click()),
    );
    // Четыре загрузки разом идут дольше обычной: ждём исхода, а при ошибке видим её текст
    for (const client of clients) {
      const sent = client.page.getByRole("heading", { name: "Заявка отправлена!" });
      const failed = client.page.locator(".order-error");
      await expect(sent.or(failed)).toBeVisible({ timeout: 30_000 });
      await expect(failed, client.name).toHaveCount(0);
    }

    const auth = { headers: { Authorization: `JWT ${adminToken()}` } };
    const saved: string[] = [];
    for (const { name } of clients) {
      const order = await findOrder(request, adminToken(), name);
      expect(order.references).toHaveLength(1);
      const file = await request.get(order.references[0].url, auth);
      saved.push((await file.body()).toString("base64"));
    }
    // Сохранённый файл каждой заявки — её же картинка: ближе всех к отправленной и почти совпадает с ней
    await page.goto("/");
    const distances = await imageDistances(
      page,
      clients.map((client) => client.sent),
      saved,
    );
    for (const [i, row] of distances.entries()) {
      expect(row[i], clients[i].name).toBe(Math.min(...row));
      // Своя картинка после перекодирования — около 2–3, чужие работы — 40–50
      expect(row[i], clients[i].name).toBeLessThan(10);
    }
  } finally {
    for (const { context, name } of clients) {
      await context.close();
      await removeOrder(request, name);
    }
  }
});

test("заявка с макетом и референсом: в заказе и картинки макета, и референс", async ({
  page,
  request,
}, testInfo) => {
  const name = `E2E design+ref ${testInfo.project.name} ${Date.now()}`;
  try {
    await page.goto("/order");
    await page.evaluate(
      (value) => localStorage.setItem("constructor-order-design", JSON.stringify(value)),
      design,
    );
    await page.reload();
    await expect(page.getByText("Макет из конструктора")).toBeVisible();
    // С макетом блок референсов есть, а подписи про примерку нет
    await expect(references(page).getByText("примерить в конструкторе")).toHaveCount(0);
    await attach(page, WORKS[0]);
    await expect(references(page).getByRole("listitem")).toHaveCount(1);
    await fillForm(page, name);
    await submit(page);

    const order = await findOrder(request, adminToken(), name);
    expect(order.preview?.mimeType).toBe("image/png");
    expect(order.sources).toHaveLength(1);
    expect(order.references).toHaveLength(1);
    expect(order.references[0].id).not.toBe(order.sources[0].id);
  } finally {
    await removeOrder(request, name);
  }
});

test("референсы: не больше трёх, неподходящий файл отклонён, один можно убрать", async ({
  page,
}) => {
  await page.goto("/order");
  const items = references(page).getByRole("listitem");
  const add = references(page).getByRole("button", { name: "приложить картинку" });

  await references(page)
    .locator("input[type=file]")
    .setInputFiles({
      name: "document.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });
  await expect(references(page).getByRole("alert")).toContainText(
    "document.pdf: Подойдут только JPG, PNG или WEBP",
  );
  await expect(items).toHaveCount(0);

  // Один приложен, выбраны ещё три: проходят первые два, про третий — сообщение о лимите
  await attach(page, WORKS[0]);
  await expect(items).toHaveCount(1);
  await attach(page, [WORKS[1], WORKS[2], WORKS[0]]);
  await expect(items).toHaveCount(3);
  await expect(references(page).getByRole("alert")).toContainText("не больше 3 изображений");
  await expect(add).toBeDisabled();

  await attach(page, WORKS[1]);
  await expect(references(page).getByRole("alert")).toContainText("не больше 3 изображений");
  await expect(items).toHaveCount(3);

  await references(page).getByRole("button", { name: "Убрать work-02.jpg" }).click();
  await expect(items).toHaveCount(2);
  await expect(add).toBeEnabled();
  await expect.poll(() => storedReferences(page)).toBe(2);
});

test("при покупке готового чехла блока референсов нет", async ({ page, request }, testInfo) => {
  const auth = { headers: { Authorization: `JWT ${adminToken()}` } };
  const work = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0];
  const created = await request.post("/api/products", {
    ...auth,
    data: {
      title: `E2E чехол без референсов ${testInfo.project.name} ${Date.now()}`,
      phoneModel: "iPhone E2E",
      price: 1234,
      status: "available",
      visible: true,
      photo: work.photo,
    },
  });
  expect(created.ok()).toBe(true);
  const product = (await created.json()).doc;
  try {
    await page.goto(`/order?product=${product.id}`);
    await expect(page.getByLabel("Комментарий к покупке")).toBeVisible();
    await expect(references(page)).toHaveCount(0);
  } finally {
    await request.delete(`/api/products/${product.id}`, auth);
  }
});

test("текст формы и референсы переживают перезагрузку и уход в конструктор, после отправки очищаются", async ({
  page,
  request,
}, testInfo) => {
  const name = `E2E draft ${testInfo.project.name} ${Date.now()}`;
  const expectDraft = async () => {
    await expect(page.getByLabel("Как тебя зовут?")).toHaveValue(name);
    await expect(page.getByLabel("Твоя почта")).toHaveValue("e2e@example.com");
    await expect(page.getByLabel("Модель телефона")).toHaveValue("iPhone 16");
    await expect(page.getByLabel("Уровень сложности")).toHaveValue("medium");
    await expect(page.getByLabel("Твоя идея")).toHaveValue("Тестовый заказ из Playwright");
    await expect(references(page).getByRole("listitem")).toHaveCount(2);
  };
  try {
    await page.goto("/order");
    await fillForm(page, name);
    await attach(page, WORKS.slice(0, 2));
    await page.getByLabel(/Я согласен\(на\) на обработку/).check();
    await expectDraft();
    await expect.poll(() => storedReferences(page)).toBe(2);

    await page.reload();
    await expectDraft();
    // Согласие дают заново при каждой отправке
    await expect(page.getByLabel(/Я согласен\(на\) на обработку/)).not.toBeChecked();

    // «Примерить»: в конструкторе одна картинка — первый референс, приветствия нет; она остаётся и после обновления
    await references(page).getByRole("button", { name: "примерить в конструкторе" }).click();
    await expect(page).toHaveURL(/\/constructor$/);
    await expect(page.locator(".layer-hit")).toHaveCount(1);
    await expect(page.getByRole("dialog", { name: "Создадим твой чехол?" })).toBeHidden();
    await page.reload();
    await expect(page.locator(".layer-hit")).toHaveCount(1);

    await page.goto("/order");
    await expectDraft();

    await submit(page);
    expect(await page.evaluate(() => localStorage.getItem("order-draft"))).toBeNull();
    await expect.poll(() => storedReferences(page)).toBe(0);

    // Новая заявка после обновления страницы — пустая форма, а конструктор — пустой
    await page.reload();
    await expect(page.getByLabel("Как тебя зовут?")).toHaveValue("");
    await expect(page.getByLabel("Твоя идея")).toHaveValue("");
    await expect(references(page).getByRole("listitem")).toHaveCount(0);
    await page.goto("/constructor");
    await expect(page.locator(".constructor-preview input[type=file]")).toBeAttached();
    await expect(page.locator(".layer-hit")).toHaveCount(0);
  } finally {
    await removeOrder(request, name);
  }
});
