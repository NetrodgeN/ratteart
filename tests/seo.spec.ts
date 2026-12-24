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

/** Заголовок и мета-теги из <head> по их name или property */
async function metaTags(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text();
  const head = html.slice(0, html.indexOf("</head>"));
  const tags = [...head.matchAll(/<meta (?:name|property)="([^"]*)" content="([^"]*)"/g)];
  return Object.fromEntries([
    ["title", head.match(/<title>([^<]*)<\/title>/)?.[1]],
    ...tags.map((tag) => [tag[1], tag[2]]),
  ]) as Record<string, string | undefined>;
}

/** Все блоки JSON-LD из ответа сервера */
async function jsonLd(request: APIRequestContext, path: string): Promise<unknown[]> {
  const html = await (await request.get(path)).text();
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (script) => JSON.parse(script[1]),
  );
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

/* Карточка ссылки в мессенджере: те же тексты, что у страницы в поиске, и общая картинка */
for (const path of indexed) {
  test(`${path} показывается карточкой с картинкой`, async ({ request }) => {
    const meta = await metaTags(request, path);

    expect(meta["og:title"]).toBeTruthy();
    expect(meta["og:title"]).toBe(meta.title);
    expect(meta["og:description"]).toBeTruthy();
    expect(meta["og:description"]).toBe(meta.description);
    expect(meta["og:url"] && new URL(meta["og:url"]).href).toBe(`${site}${path}`);
    expect(meta["og:image"]).toBe(`${site}/link-preview.jpg`);
    expect([meta["og:image:width"], meta["og:image:height"]]).toEqual(["1200", "630"]);
  });
}

test("картинка превью открывается и она заявленного размера", async ({ page }) => {
  await page.goto("/link-preview.jpg");

  const size = await page
    .locator("img")
    .evaluate((image: HTMLImageElement) => [image.naturalWidth, image.naturalHeight]);
  expect(size).toEqual([1200, 630]);
});

test("главная называет мастерскую в JSON-LD: только Organization и WebSite", async ({
  request,
}) => {
  const data = await jsonLd(request, "/");

  // Целиком: другой разметке (Product, FAQ, LocalBusiness) и данным оператора здесь не место
  expect(data).toEqual([
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          name: "Роспись чехла для телефона",
          url: `${site}/`,
          logo: `${site}/mascot/avatar.png`,
          sameAs: ["https://t.me/Sopunka"],
        },
        { "@type": "WebSite", name: "Роспись чехла для телефона", url: `${site}/` },
      ],
    },
  ]);
});

test("на остальных страницах JSON-LD нет", async ({ request }) => {
  for (const path of indexed.slice(1)) expect(await jsonLd(request, path)).toEqual([]);
});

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
