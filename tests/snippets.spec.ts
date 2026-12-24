import { auth, expect, test, type APIRequestContext } from "./fixtures";

/* Заголовок и описание страницы в поиске: правка в админке (глобал «SEO») и возврат к тексту из кода.
   Тесты меняют один global: по очереди и в одном проекте */
test.describe.configure({ mode: "serial" });
test.beforeEach(({ isMobile }) => test.skip(isMobile, "достаточно одного прогона"));

type Snippet = { title?: string | null; description?: string | null };

// Тексты из кода записаны здесь отдельно, чтобы тест мог с ним разойтись
const DEFAULT = {
  title: "Вопросы · Роспись чехла для телефона",
  description: "Ответы на частые вопросы о том, как я расписываю чехлы и как сделать заказ.",
};
const EDITED = { title: "E2E Заголовок вопросов", description: "E2E Описание страницы вопросов" };

const save = async (request: APIRequestContext, faq: Snippet) => {
  const response = await request.post("/api/globals/seo", { ...auth(), data: { faq } });
  expect(response.ok()).toBe(true);
};

/* Ответ сервера как есть: сниппет должен быть в <head> без JavaScript */
async function snippet(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text();
  const head = html.slice(0, html.indexOf("</head>"));
  return {
    title: head.match(/<title>([^<]*)<\/title>/)?.[1],
    description: head.match(/<meta name="description" content="([^"]*)"/)?.[1],
  };
}

/** Тексты карточки ссылки в мессенджере */
async function linkPreview(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text();
  return {
    title: html.match(/<meta property="og:title" content="([^"]*)"/)?.[1],
    description: html.match(/<meta property="og:description" content="([^"]*)"/)?.[1],
  };
}

let original: Snippet | undefined;

test.beforeAll(async ({ request, isMobile }) => {
  if (isMobile) return;
  const response = await request.get("/api/globals/seo", auth());
  // Не прочитали — не трогаем: afterAll записал бы пустое поверх данных разработчика
  expect(response.ok()).toBe(true);
  original = (await response.json()).faq ?? {};
});

test.afterAll(async ({ request, isMobile }) => {
  // afterAll идёт и после упавшего beforeAll: не прочитали — не пишем
  if (!isMobile && original) await save(request, original);
});

test("правка видна сразу, а стёртое поле возвращает текст из кода", async ({ request }) => {
  await save(request, { title: "", description: "" });
  expect(await snippet(request, "/faq")).toEqual(DEFAULT);

  await save(request, EDITED);
  expect(await snippet(request, "/faq")).toEqual(EDITED);
  expect(await linkPreview(request, "/faq")).toEqual(EDITED);

  // Пробелы — то же, что пусто
  await save(request, { title: "   ", description: "" });
  expect(await snippet(request, "/faq")).toEqual(DEFAULT);
});

test("у каждой индексируемой страницы свои заголовок и описание", async ({ request }) => {
  const paths = ((await (await request.get("/sitemap.xml")).text()).match(/<loc>[^<]*/g) ?? []).map(
    (loc) => new URL(loc.slice("<loc>".length)).pathname,
  );
  const snippets = await Promise.all(paths.map((path) => snippet(request, path)));

  for (const field of ["title", "description"] as const) {
    const texts = snippets.map((page) => page[field]);
    expect(texts.every(Boolean)).toBe(true);
    expect(new Set(texts).size).toBe(paths.length);
  }
});

test("посетитель не может изменить сниппеты, а в админке они есть", async ({ page, request }) => {
  const denied = await request.post("/api/globals/seo", { data: { faq: EDITED } });
  expect(denied.status()).toBe(403);

  await page.goto("/");
  await page
    .context()
    .addCookies([
      { name: "payload-token", value: process.env.TEST_ADMIN_TOKEN ?? "", url: page.url() },
    ]);
  await page.goto("/admin/globals/seo");
  for (const label of ["Заголовок", "Описание"]) {
    await expect(page.getByLabel(label)).toHaveCount(10);
  }
});
