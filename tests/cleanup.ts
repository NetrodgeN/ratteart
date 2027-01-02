/**
 * Уборка за e2e-тестами: заказы (файлы удаляются вместе с ними) и готовые чехлы, чьё имя начинается с «E2E ».
 * Так же — отзывы, работы портфолио и картинки media с описанием на «E2E ». Ещё стирает выдуманные данные в global «Оператор» (operator.spec.ts) и «SEO» (snippets.spec.ts).
 * Тесты убирают за собой сами, но при таймауте Playwright закрывает `request` раньше, чем срабатывает `finally`,
 * и данные оставались в базе. Поэтому уборка ещё и в начале и в конце всего прогона (global-setup / global-teardown).
 * Остальные globals возвращает фикстура keepGlobal (tests/fixtures.ts).
 * Все тестовые заказы и чехлы обязаны называться с префикса «E2E »
 */
export const TEST_PREFIX = "E2E ";

type GlobalDoc = { fullName?: string; faq?: { title?: string } };

type Doc = {
  id: number;
  name?: string;
  title?: string;
  alt?: string;
  email?: string;
};

export async function cleanupTestData(baseURL: string, token: string) {
  const headers = { Authorization: `JWT ${token}` };
  const list = async (collection: string, field: string) => {
    const where = `where[${field}][like]=${encodeURIComponent(TEST_PREFIX.trim())}`;
    const response = await fetch(`${baseURL}/api/${collection}?${where}&depth=0&limit=1000`, {
      headers,
    });
    if (!response.ok)
      throw new Error(`Уборка: не удалось прочитать ${collection}: ${response.status}`);
    // like ищет подстроку — оставляем только то, что начинается с префикса.
    // Ровно «E2E» тоже тестовое: в локальной базе остались такие чехлы от старых прогонов
    return ((await response.json()).docs as Doc[]).filter((doc) => {
      const value = String(doc[field as keyof Doc] ?? "");
      return value.startsWith(TEST_PREFIX) || value === TEST_PREFIX.trim();
    });
  };
  const remove = (collection: string, id: number) =>
    fetch(`${baseURL}/api/${collection}/${id}`, { method: "DELETE", headers });

  // Сначала заказы: они ссылаются на чехлы и файлы
  const orders = await list("orders", "name");
  for (const order of orders) await remove("orders", order.id);
  const products = await list("products", "title");
  for (const product of products) await remove("products", product.id);
  for (const review of await list("reviews", "name")) await remove("reviews", review.id);
  for (const work of await list("portfolio", "title")) await remove("portfolio", work.id);
  for (const image of await list("media", "alt")) await remove("media", image.id);

  /** Выдуманные данные в global: `marker` — поле, по которому их узнают, `empty` — чем заменить */
  const clearGlobal = async (
    slug: string,
    marker: (doc: GlobalDoc) => string | undefined,
    empty: object,
  ) => {
    const url = `${baseURL}/api/globals/${slug}`;
    const doc = await (await fetch(url, { headers })).json();
    if (!marker(doc)?.startsWith(TEST_PREFIX)) return;
    await fetch(url, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(empty),
    });
  };
  await clearGlobal("operator", (doc) => doc.fullName, { fullName: "", inn: "", email: "" });
  await clearGlobal("seo", (doc) => doc.faq?.title, { faq: { title: "", description: "" } });

  // Пользователи тестов роли «Художник»; тестового админа (e2e-admin) не трогаем
  const users = await fetch(`${baseURL}/api/users?where[email][like]=e2e-artist-&limit=1000`, {
    headers,
  });
  if (!users.ok) throw new Error(`Уборка: не удалось прочитать users: ${users.status}`);
  for (const user of (await users.json()).docs as Doc[]) {
    if (user.email?.startsWith("e2e-artist-")) await remove("users", user.id);
  }

  if (orders.length || products.length) {
    console.log(`Уборка за тестами: заказов ${orders.length}, чехлов ${products.length}`);
  }
}
