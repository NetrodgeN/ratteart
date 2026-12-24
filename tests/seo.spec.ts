import { type APIRequestContext, expect, test } from "./fixtures";

/* Что видят поисковики: один адрес сайта и только нужные страницы. Адрес — из SITE_URL,
   а без него (локально и в CI) — тот, на котором отвечает dev-сервер */
const site = new URL(process.env.SITE_URL || `http://localhost:${process.env.DEV_PORT || "8443"}`)
  .origin;

// Список из решения по SEO — записан здесь отдельно от кода, чтобы тест мог с ним разойтись
const indexed = [
  "/",
  "/prices",
  "/faq",
  "/portfolio",
  "/shop",
  "/constructor",
  "/order",
  "/privacy",
  "/consent",
  "/cookies",
];

test("robots.txt закрывает админку и API, но не картинки, и указывает на sitemap", async ({
  request,
}) => {
  const response = await request.get("/robots.txt");

  expect(response.status()).toBe(200);
  const lines = (await response.text()).split("\n").filter(Boolean);
  expect(lines).toEqual([
    "User-Agent: *",
    "Allow: /api/media/",
    "Disallow: /admin",
    "Disallow: /api",
    `Sitemap: ${site}/sitemap.xml`,
  ]);
});

test("sitemap.xml перечисляет индексируемые страницы без lastModified", async ({ request }) => {
  const response = await request.get("/sitemap.xml");

  expect(response.status()).toBe(200);
  const xml = await response.text();
  const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  expect(locations).toEqual(indexed.map((path) => `${site}${path}`));
  expect(xml).not.toContain("lastmod");
});

/* Ответ сервера как есть, без браузера: canonical и robots должны быть сразу в <head> —
   боты мессенджеров и поисковиков не все исполняют JavaScript */
async function head(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text();
  const head = html.slice(0, html.indexOf("</head>"));
  const attribute = (pattern: RegExp) => head.match(pattern)?.[1];
  return {
    canonical: attribute(/<link rel="canonical" href="([^"]*)"/),
    robots: attribute(/<meta name="robots" content="([^"]*)"/),
  };
}

for (const path of indexed) {
  test(`${path} индексируется и называет свой canonical`, async ({ request }) => {
    const { canonical, robots } = await head(request, path);

    expect(new URL(canonical!).href).toBe(`${site}${path}`);
    expect(robots).toBe("index, follow");
  });
}

for (const [path, canonicalPath] of [
  ["/portfolio?work=1", "/portfolio"],
  ["/order?product=1", "/order"],
  ["/?preview", "/"],
]) {
  test(`canonical ${path} — без параметров`, async ({ request }) => {
    const { canonical } = await head(request, path);

    expect(new URL(canonical!).href).toBe(`${site}${canonicalPath}`);
  });
}

for (const path of ["/ui-kit", "/admin", "/admin/login"]) {
  test(`${path} закрыт от индексации`, async ({ request }) => {
    const { canonical, robots } = await head(request, path);

    expect(robots).toContain("noindex");
    expect(canonical).toBeUndefined();
  });
}

// Браузер помнит HSTS: выданный dev-сервером заголовок увёл бы localhost на https
test("dev-сервер не отдаёт HSTS", async ({ request }) => {
  const response = await request.get("/");

  expect(response.headers()["strict-transport-security"]).toBeUndefined();
});

test("политика называет сайт тем же адресом, что и canonical", async ({ page }) => {
  await page.goto("/privacy");

  await expect(page.locator("article").getByRole("link", { name: site }).first()).toHaveAttribute(
    "href",
    site,
  );
});
