import { type APIRequestContext, expect, test } from "./fixtures";

// Только REST — в мобильном проекте прогонять то же самое незачем, а общие чехлы менялись бы параллельно
test.skip(({ isMobile }) => isMobile, "достаточно одного прогона");

// Токен из tests/global-setup.ts — свой вход здесь сбивал бы сессии параллельных тестов
const auth = () => ({ headers: { Authorization: `JWT ${process.env.TEST_ADMIN_TOKEN}` } });

const DAY_MS = 24 * 60 * 60 * 1000;

async function createOrder(request: APIRequestContext, data: Record<string, unknown> = {}) {
  const response = await request.post("/api/orders", {
    ...auth(),
    data: {
      name: `E2E admin ${Date.now()}`,
      email: "e2e@example.com",
      idea: "тест",
      consentAt: new Date().toISOString(),
      ...data,
    },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()).doc as { id: number };
}

async function updateOrder(request: APIRequestContext, id: number, data: Record<string, unknown>) {
  const response = await request.patch(`/api/orders/${id}`, { ...auth(), data });
  expect(response.ok()).toBe(true);
  return (await response.json()).doc as {
    status: string;
    attention: string;
    productWarning: string | null;
  };
}

async function createProduct(request: APIRequestContext, status: string) {
  // Фото — любой работы из портфолио, как в shop.spec.ts
  const work = (await (await request.get("/api/portfolio?limit=1&depth=0")).json()).docs[0];
  const response = await request.post("/api/products", {
    ...auth(),
    data: {
      title: `E2E отмена ${Date.now()}`,
      phoneModel: "iPhone E2E",
      price: 1000,
      status,
      visible: false,
      photo: work.photo,
    },
  });
  expect(response.ok()).toBe(true);
  return (await response.json()).doc as { id: number; title: string };
}

const productStatus = async (request: APIRequestContext, id: number) =>
  (await (await request.get(`/api/products/${id}?depth=0`, auth())).json()).status as string;

test("REST игнорирует переданный id заказа и отзыва", async ({ request }) => {
  const id = 1_000_000_000;
  const order = await createOrder(request, { id });
  try {
    expect(String(order.id)).toMatch(/^[1-9]\d{5}$/);
    const response = await request.post("/api/reviews", {
      ...auth(),
      data: { id, name: "E2E отзыв", text: "тест", score: 5, published: false },
    });
    expect(response.ok()).toBe(true);
    const review = (await response.json()).doc;
    try {
      expect(review.id).not.toBe(id);
    } finally {
      await request.delete(`/api/reviews/${review.id}`, auth());
    }
  } finally {
    await request.delete(`/api/orders/${order.id}`, auth());
  }
});

test("подсказка «Клиент не написал?» только у нового заказа старше трёх суток", async ({
  request,
}) => {
  const order = await createOrder(request);
  try {
    expect((await updateOrder(request, order.id, {})).attention).toBe("");

    const old = new Date(Date.now() - 4 * DAY_MS).toISOString();
    expect((await updateOrder(request, order.id, { createdAt: old })).attention).toBe(
      "Клиент не написал?",
    );

    expect((await updateOrder(request, order.id, { status: "discussion" })).attention).toBe("");
  } finally {
    await request.delete(`/api/orders/${order.id}`, auth());
  }
});

test("номер заказа ищется в списке заказов админки", async ({ page, request, baseURL }) => {
  const name = `E2E поиск ${Date.now()}`;
  const order = await createOrder(request, { name });
  try {
    // Тот же токен, что у REST-запросов: новый вход сбил бы сессии параллельных тестов
    await page
      .context()
      .addCookies([{ name: "payload-token", value: process.env.TEST_ADMIN_TOKEN!, url: baseURL! }]);
    await page.goto("/admin/collections/orders");
    await page.getByPlaceholder(/Искать по/).fill(String(order.id));
    await expect(page).toHaveURL(new RegExp(`search=${order.id}`));
    await expect(page.getByRole("row", { name: new RegExp(name) })).toBeVisible();
  } finally {
    await request.delete(`/api/orders/${order.id}`, auth());
  }
});

test.describe("готовый чехол при отмене заказа", () => {
  test("отмена возвращает забронированный чехол в продажу, возврат из отмены бронирует снова", async ({
    request,
  }) => {
    const product = await createProduct(request, "reserved");
    const order = await createOrder(request, { product: product.id });
    try {
      await updateOrder(request, order.id, { status: "cancelled" });
      expect(await productStatus(request, product.id)).toBe("available");

      const back = await updateOrder(request, order.id, { status: "discussion" });
      expect(back.productWarning).toBeNull();
      expect(await productStatus(request, product.id)).toBe("reserved");
    } finally {
      await request.delete(`/api/orders/${order.id}`, auth());
      await request.delete(`/api/products/${product.id}`, auth());
    }
  });

  test("отмена одного из двух заказов на чехол не снимает бронь другого", async ({ request }) => {
    const product = await createProduct(request, "reserved");
    const active = await createOrder(request, { product: product.id });
    // Второй заказ на тот же чехол — например, заведённый художницей в админке
    const duplicate = await createOrder(request, { product: product.id });
    try {
      await updateOrder(request, duplicate.id, { status: "cancelled" });
      expect(await productStatus(request, product.id)).toBe("reserved");

      // Когда отменён и последний активный заказ — чехол возвращается на витрину
      await updateOrder(request, active.id, { status: "cancelled" });
      expect(await productStatus(request, product.id)).toBe("available");
    } finally {
      await request.delete(`/api/orders/${active.id}`, auth());
      await request.delete(`/api/orders/${duplicate.id}`, auth());
      await request.delete(`/api/products/${product.id}`, auth());
    }
  });

  test("проданный чехол при отмене не меняется", async ({ request }) => {
    const product = await createProduct(request, "sold");
    const order = await createOrder(request, { product: product.id });
    try {
      await updateOrder(request, order.id, { status: "cancelled" });
      expect(await productStatus(request, product.id)).toBe("sold");
    } finally {
      await request.delete(`/api/orders/${order.id}`, auth());
      await request.delete(`/api/products/${product.id}`, auth());
    }
  });

  test("возврат из отмены при занятом чехле сохраняет статус и показывает предупреждение", async ({
    request,
  }) => {
    const product = await createProduct(request, "reserved");
    const order = await createOrder(request, { product: product.id });
    try {
      await updateOrder(request, order.id, { status: "cancelled" });
      // Пока заказ был отменён, чехол забронировали по другому заказу
      await request.patch(`/api/products/${product.id}`, {
        ...auth(),
        data: { status: "reserved" },
      });

      const back = await updateOrder(request, order.id, { status: "discussion" });
      expect(back.status).toBe("discussion");
      expect(back.productWarning).toContain(product.title);
      expect(await productStatus(request, product.id)).toBe("reserved");

      // Снова в отмену: бронь чужая, снимать её нельзя
      expect(
        (await updateOrder(request, order.id, { status: "cancelled" })).productWarning,
      ).toBeNull();
      expect(await productStatus(request, product.id)).toBe("reserved");
    } finally {
      await request.delete(`/api/orders/${order.id}`, auth());
      await request.delete(`/api/products/${product.id}`, auth());
    }
  });
});

test.describe("готовый чехол при удалении заказа", () => {
  const cases = [
    { name: "брошенный заказ возвращает чехол в продажу", order: "new", after: "available" },
    { name: "отправленный заказ не возвращает чехол", order: "shipped", after: "reserved" },
    { name: "отменённый заказ не снимает новую бронь", order: "cancelled", after: "reserved" },
  ];
  for (const { name, order: status, after } of cases) {
    test(name, async ({ request }) => {
      const product = await createProduct(request, "reserved");
      const order = await createOrder(request, { product: product.id, status });
      try {
        const response = await request.delete(`/api/orders/${order.id}`, auth());
        expect(response.ok()).toBe(true);
        expect(await productStatus(request, product.id)).toBe(after);
      } finally {
        await request.delete(`/api/orders/${order.id}`, auth());
        await request.delete(`/api/products/${product.id}`, auth());
      }
    });
  }

  test("чехол остаётся в брони, пока на него есть другой заказ", async ({ request }) => {
    const product = await createProduct(request, "reserved");
    const first = await createOrder(request, { product: product.id });
    const second = await createOrder(request, { product: product.id });
    try {
      await request.delete(`/api/orders/${first.id}`, auth());
      expect(await productStatus(request, product.id)).toBe("reserved");

      await request.delete(`/api/orders/${second.id}`, auth());
      expect(await productStatus(request, product.id)).toBe("available");
    } finally {
      await request.delete(`/api/orders/${first.id}`, auth());
      await request.delete(`/api/orders/${second.id}`, auth());
      await request.delete(`/api/products/${product.id}`, auth());
    }
  });
});

test("заказ из админки не создаёт уведомление", async ({ page, baseURL, request }) => {
  const order = await createOrder(request);
  try {
    await page
      .context()
      .addCookies([{ name: "payload-token", value: process.env.TEST_ADMIN_TOKEN!, url: baseURL! }]);
    await page.goto(`/admin/collections/orders/${order.id}`);
    await expect(page.getByText("Telegram · Без уведомления")).toBeVisible();
    expect(
      (
        await request.post("/api/telegram/retry", {
          ...auth(),
          data: { id: order.id, attempts: 0 },
        })
      ).ok(),
    ).toBe(false);
  } finally {
    await request.delete(`/api/orders/${order.id}`, auth());
  }
});
