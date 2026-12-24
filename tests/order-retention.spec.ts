import { existsSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { type APIRequestContext, expect, test } from "./fixtures";

// Админка и REST — в мобильном проекте прогонять то же самое незачем
test.skip(({ isMobile }) => isMobile, "достаточно одного прогона");

// Токен из tests/global-setup.ts — свой вход админом здесь сбивал бы сессии параллельных тестов
const headers = (token = process.env.TEST_ADMIN_TOKEN) => ({ Authorization: `JWT ${token}` });

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const yearAgo = () => new Date(Date.now() - 366 * 24 * 60 * 60 * 1000).toISOString();

type Order = { id: number; status: string; closedAt: string | null; attention: string };
type OrderFile = { id: number; filename: string };

async function createOrder(request: APIRequestContext, data: Record<string, unknown> = {}) {
  const response = await request.post("/api/orders", {
    headers: headers(),
    data: {
      name: `E2E retention ${Date.now()}`,
      email: "e2e@example.com",
      idea: "тест",
      consentAt: new Date().toISOString(),
      ...data,
    },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()).doc as Order;
}

async function updateOrder(request: APIRequestContext, id: number, data: Record<string, unknown>) {
  const response = await request.patch(`/api/orders/${id}`, { headers: headers(), data });
  expect(response.ok()).toBe(true);
  return (await response.json()).doc as Order;
}

async function createFile(request: APIRequestContext) {
  const response = await request.post("/api/order-files", {
    headers: headers(),
    multipart: {
      file: { name: `e2e-${Date.now()}.png`, mimeType: "image/png", buffer: PIXEL },
    },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()).doc as OrderFile;
}

/** Заказ с превью, картинкой макета и референсом */
async function createOrderWithFiles(request: APIRequestContext, name?: string) {
  const files = [await createFile(request), await createFile(request), await createFile(request)];
  const [preview, source, reference] = files.map((file) => file.id);
  const order = await createOrder(request, {
    preview,
    sources: [source],
    references: [reference],
    ...(name ? { name } : {}),
  });
  return { order, files };
}

// Тесты и dev-сервер работают в одном каталоге репозитория
const onDisk = (file: OrderFile) => existsSync(path.resolve("media/orders", file.filename));

async function expectFilesGone(request: APIRequestContext, files: OrderFile[]) {
  for (const file of files) {
    const response = await request.get(`/api/order-files/${file.id}`, { headers: headers() });
    expect(response.status()).toBe(404);
    expect(onDisk(file)).toBe(false);
  }
}

/** Вход в админку с готовым токеном: новый вход сбил бы сессии параллельных тестов */
const signIn = (page: Page, baseURL: string, token = process.env.TEST_ADMIN_TOKEN!) =>
  page.context().addCookies([{ name: "payload-token", value: token, url: baseURL }]);

/** Отдельный пользователь с ролью «Художник» */
async function createArtist(request: APIRequestContext) {
  const email = `e2e-artist-${Date.now()}@chehole.test`;
  const password = `E2e-${Date.now()}-artist`;
  const created = await request.post("/api/users", {
    headers: headers(),
    data: { email, password, role: "artist" },
  });
  expect(created.ok()).toBe(true);
  const id = (await created.json()).doc.id as number;
  const login = await request.post("/api/users/login", { data: { email, password } });
  expect(login.ok()).toBe(true);
  return { id, token: (await login.json()).token as string };
}

test("дата закрытия ставится, не меняется между закрытыми статусами и очищается", async ({
  request,
}) => {
  const order = await createOrder(request);
  try {
    expect(order.closedAt ?? null).toBeNull();
    const shipped = await updateOrder(request, order.id, { status: "shipped" });
    expect(shipped.closedAt).not.toBeNull();
    const cancelled = await updateOrder(request, order.id, { status: "cancelled" });
    expect(cancelled.closedAt).toBe(shipped.closedAt);
    expect((await updateOrder(request, order.id, { notes: "x" })).closedAt).toBe(shipped.closedAt);
    expect((await updateOrder(request, order.id, { status: "discussion" })).closedAt).toBeNull();
  } finally {
    await request.delete(`/api/orders/${order.id}`, { headers: headers() });
  }
});

test("«Пора удалить» видно в списке у старых закрытых и новых заказов", async ({
  page,
  request,
  baseURL,
}) => {
  const mark = `E2E срок ${Date.now()}`;
  const closed = await createOrder(request, { name: `${mark} закрытый`, status: "shipped" });
  const abandoned = await createOrder(request, { name: `${mark} брошенный` });
  // Отменён только что, а заявке больше года: срок идёт с отправки
  const cancelled = await createOrder(request, { name: `${mark} отменённый`, status: "cancelled" });
  try {
    expect(closed.attention).toBe("");
    await updateOrder(request, closed.id, { closedAt: yearAgo() });
    await updateOrder(request, abandoned.id, { createdAt: yearAgo() });
    await updateOrder(request, cancelled.id, { createdAt: yearAgo() });

    await signIn(page, baseURL!);
    await page.goto(`/admin/collections/orders?search=${encodeURIComponent(mark)}`);
    for (const name of ["закрытый", "брошенный", "отменённый"]) {
      await expect(page.getByRole("row", { name: new RegExp(`${mark} ${name}`) })).toContainText(
        "Пора удалить",
      );
    }
    // Таймера нет: помеченный заказ остаётся, пока его не удалят
    expect((await updateOrder(request, closed.id, {})).attention).toBe("Пора удалить");
  } finally {
    await request.delete(`/api/orders/${closed.id}`, { headers: headers() });
    await request.delete(`/api/orders/${abandoned.id}`, { headers: headers() });
    await request.delete(`/api/orders/${cancelled.id}`, { headers: headers() });
  }
});

test("файл заказа без входа не скачать, в том числе через публичный адрес media", async ({
  request,
  playwright,
  baseURL,
}) => {
  const file = await createFile(request);
  const publicImage = await request.post("/api/media", {
    headers: headers(),
    multipart: {
      file: { name: `e2e-${Date.now()}.png`, mimeType: "image/png", buffer: PIXEL },
      _payload: JSON.stringify({ alt: "E2E публичная картинка" }),
    },
  });
  expect(publicImage.ok()).toBe(true);
  const media = (await publicImage.json()).doc as { id: number; filename: string };
  const visitor = await playwright.request.newContext({ baseURL });
  try {
    for (const url of [
      `/api/order-files/file/${file.filename}`,
      // Файлы заказов лежат внутри каталога media
      `/api/media/file/orders%2F${file.filename}`,
      `/api/media/file/orders%5C${file.filename}`,
      `/api/media/file/.%2Forders%2F${file.filename}`,
    ])
      expect((await visitor.get(url)).status(), url).toBe(403);

    expect((await visitor.get(`/api/media/file/${media.filename}`)).status()).toBe(200);
    const own = await request.get(`/api/order-files/file/${file.filename}`, { headers: headers() });
    expect(own.status()).toBe(200);
  } finally {
    await visitor.dispose();
    await request.delete(`/api/media/${media.id}`, { headers: headers() });
    await request.delete(`/api/order-files/${file.id}`, { headers: headers() });
  }
});

test("«Художник» удаляет заказ в админке вместе с файлами, но не файлы напрямую", async ({
  page,
  request,
  baseURL,
  playwright,
}) => {
  const artist = await createArtist(request);
  const { order, files } = await createOrderWithFiles(request);
  try {
    expect(files.every(onDisk)).toBe(true);
    const direct = await request.delete(`/api/order-files/${files[0].id}`, {
      headers: headers(artist.token),
    });
    expect(direct.status()).toBe(403);
    // Посетитель не удаляет. Отдельный контекст: в `request` осталась cookie входа художника
    const visitor = await playwright.request.newContext({ baseURL });
    expect((await visitor.delete(`/api/orders/${order.id}`)).status()).toBe(403);
    await visitor.dispose();
    expect(files.every(onDisk)).toBe(true);

    await signIn(page, baseURL!, artist.token);
    await page.goto(`/admin/collections/orders/${order.id}`);
    await page.locator(".doc-controls__popup button").first().click();
    await page.getByRole("button", { name: "Удалить" }).click();
    await page.getByRole("button", { name: "Подтвердить" }).click();
    await expect(page).toHaveURL(/\/admin\/collections\/orders(\?|$)/);

    await expectFilesGone(request, files);
  } finally {
    await request.delete(`/api/orders/${order.id}`, { headers: headers() });
    await request.delete(`/api/users/${artist.id}`, { headers: headers() });
  }
});

test("массовое удаление в админке убирает файлы всех выбранных заказов", async ({
  page,
  request,
  baseURL,
}) => {
  const mark = `E2E массово ${Date.now()}`;
  const artist = await createArtist(request);
  const first = await createOrderWithFiles(request, `${mark} 1`);
  const second = await createOrderWithFiles(request, `${mark} 2`);
  // Один файл на два заказа: его можно выбрать в админке вручную
  await updateOrder(request, second.order.id, { preview: first.files[0].id });
  const kept = await createOrder(request, { sources: [first.files[1].id] });
  try {
    await signIn(page, baseURL!, artist.token);
    await page.goto(`/admin/collections/orders?search=${encodeURIComponent(mark)}`);
    await expect(page.getByRole("row", { name: new RegExp(mark) })).toHaveCount(2);
    await page.locator("thead input[type=checkbox]").check();
    await page.getByRole("button", { name: "Удалить" }).first().click();
    await page.getByRole("button", { name: "Подтвердить" }).click();
    await expect(page.getByRole("row", { name: new RegExp(mark) })).toHaveCount(0);

    // Картинку, выбранную ещё и в живом заказе, удалять нельзя
    const shared = first.files[1];
    expect(onDisk(shared)).toBe(true);
    await expectFilesGone(
      request,
      [...first.files, ...second.files].filter(
        (file) => file.id !== shared.id && file.id !== second.files[0].id,
      ),
    );
  } finally {
    for (const { id } of [first.order, second.order, kept]) {
      await request.delete(`/api/orders/${id}`, { headers: headers() });
    }
    // Прежнее превью второго заказа осталось без заказа
    await request.delete(`/api/order-files/${second.files[0].id}`, { headers: headers() });
    await request.delete(`/api/users/${artist.id}`, { headers: headers() });
  }
});
