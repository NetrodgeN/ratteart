/**
 * Уборка за e2e-тестами: заказы (файлы удаляются вместе с ними) и готовые чехлы, чьё имя начинается с «E2E ».
 * Ещё стирает выдуманные данные в global «Оператор» (operator.spec.ts) и «SEO» (snippets.spec.ts).
 * Тесты убирают за собой сами, но при таймауте Playwright закрывает `request` раньше, чем срабатывает `finally`,
 * и данные оставались в базе. Поэтому уборка ещё и в начале и в конце всего прогона (global-setup / global-teardown).
 * Все тестовые заказы и чехлы обязаны называться с префикса «E2E »
 */
export const TEST_PREFIX = "E2E ";

type Doc = {
  id: number;
  name?: string;
  title?: string;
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

  const operator = await (await fetch(`${baseURL}/api/globals/operator`, { headers })).json();
  if (String(operator.fullName ?? "").startsWith(TEST_PREFIX)) {
    await fetch(`${baseURL}/api/globals/operator`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: "", inn: "", email: "" }),
    });
  }

  const seo = await (await fetch(`${baseURL}/api/globals/seo`, { headers })).json();
  if (String(seo.faq?.title ?? "").startsWith(TEST_PREFIX)) {
    await fetch(`${baseURL}/api/globals/seo`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ faq: { title: "", description: "" } }),
    });
  }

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
