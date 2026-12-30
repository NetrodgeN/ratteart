import { expect, test } from "./fixtures";

test("портфолио и подвал ведут в канал мастерской", async ({ page }) => {
  await page.goto("/portfolio");
  for (const name of ["Открыть Telegram-канал", "Telegram-канал"]) {
    const link = page.getByRole("link", { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", "https://t.me/RatteArtCases");
  }
});

const pages: { path: string; title?: string }[] = [
  { path: "/", title: "Приветствую тебя в мастерской шуршуна-рисовальщика!" },
  { path: "/portfolio", title: "Портфолио" },
  { path: "/prices", title: "Прайс-лист" },
  { path: "/faq", title: "Вопросы" },
  { path: "/constructor" },
  { path: "/shop", title: "Готовые чехлы" },
  { path: "/order" },
  { path: "/privacy", title: "Политика конфиденциальности" },
  { path: "/consent", title: "Согласие на обработку персональных данных" },
  { path: "/cookies", title: "Политика использования cookie" },
];

for (const { path, title } of pages) {
  test(`страница ${path} открывается без ошибок`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto(path);
    await expect(page.locator(".site-header")).toBeVisible();
    if (title) {
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    }

    // Нет горизонтальной прокрутки ни на десктопе, ни на телефоне
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

for (const { path } of pages) {
  test(`контент ${path} не выходит за края лэйаута`, async ({ page }) => {
    await page.goto(path);
    const outside = await page.evaluate(() => {
      const layout = document.querySelector(".page-layout")!.getBoundingClientRect();
      return (
        [...document.querySelectorAll(".page-layout *")]
          // .full-bleed — блоки, задуманные во всю ширину экрана (первый экран главной на телефоне)
          .filter((el) => {
            if (el.closest(".full-bleed")) return false;
            const box = el.getBoundingClientRect();
            return box.width > 0 && (box.left < layout.left - 1 || box.right > layout.right + 1);
          })
          .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join(".")}`)
      );
    });
    expect(outside).toEqual([]);
  });
}

test("у всех страниц одна ширина контента", async ({ page }) => {
  const widths = new Set<number>();
  for (const { path } of pages) {
    await page.goto(path);
    const box = await page.locator(".page-layout").boundingBox();
    widths.add(Math.round(box!.width));
  }
  expect(widths.size).toBe(1);
});

// Высота шапки — по содержимому (лид на телефоне под заголовком), но заголовок при переходе
// между страницами не прыгает: на всех он начинается на одной высоте
test("у страниц с шапкой заголовок на одной высоте", async ({ page }) => {
  const tops = new Set<number>();
  for (const { path, title } of pages) {
    // Главная — «выставочный зал» со своей шапкой, без общего Hero
    if (!title || path === "/" || ["/privacy", "/consent", "/cookies"].includes(path)) continue;
    await page.goto(path);
    const box = await page.locator(".hero h1").boundingBox();
    tops.add(Math.round(box!.y));
  }
  expect(tops.size).toBe(1);
});

test("блок «Как получить чехол» ведёт к трём путям", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("region", { name: "Как получить чехол" });
  await expect(menu.getByRole("link", { name: "Открыть конструктор" })).toHaveAttribute(
    "href",
    "/constructor",
  );
  await expect(menu.getByRole("link", { name: "Заказать роспись" })).toHaveAttribute(
    "href",
    "/order",
  );
  await expect(menu.getByRole("link", { name: "Готовые чехлы" })).toHaveAttribute("href", "/shop");
});

test("на главной три уровня цен и три вопроса со ссылками на подробности", async ({ page }) => {
  await page.goto("/");
  const prices = page.getByRole("region", { name: "Цены" });
  await expect(prices.locator(".prices-brief-row")).toHaveCount(3);
  await expect(prices.locator(".is-popular")).toContainText("Популярный выбор");
  await expect(prices.getByRole("link", { name: "Подробнее о ценах" })).toHaveAttribute(
    "href",
    "/prices",
  );
  const faq = page.getByRole("region", { name: "Вопросы" });
  await expect(faq.locator(".faq-item")).toHaveCount(3);
  await expect(faq.getByRole("link", { name: "Все вопросы" })).toHaveAttribute("href", "/faq");
});

test("работа с главной открывается в просмотре прямо на главной", async ({ page }) => {
  await page.goto("/");
  const card = page.locator(".portfolio-card").first();
  const title = (await card.getAttribute("aria-label"))!.match(/«(.+)»/)![1];
  await card.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("img", { name: title, exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await dialog.getByRole("button", { name: "Закрыть" }).click();
  await expect(dialog).toBeHidden();
});

test("отзывы листаются стрелками и свайпом по кругу, фото работы открывает просмотр", async ({
  page,
  request,
}) => {
  const response = await request.get("/api/reviews?where[published][equals]=true&limit=2&depth=0");
  const { totalDocs } = (await response.json()) as { totalDocs: number };
  test.skip(totalDocs < 2, "на сайте меньше двух отзывов — листать нечего");
  // На главной не больше 100 отзывов (getReviews в src/lib/content.ts)
  const total = Math.min(totalDocs, 100);

  await page.goto("/");
  const reviews = page.getByRole("region", { name: "Отзывы" });
  const count = reviews.locator(".reviews-count");
  const shown = reviews.locator(".review.is-selected");
  await expect(count).toHaveText(`1 / ${total}`);
  await expect(shown.getByRole("img", { name: /^Оценка [1-5] из 5$/ })).toBeVisible();

  // По кругу: от первого назад — к последнему, от последнего вперёд — снова к первому
  const prev = reviews.getByRole("button", { name: "Предыдущий отзыв" });
  const next = reviews.getByRole("button", { name: "Следующий отзыв" });
  await prev.click();
  await expect(count).toHaveText(`${total} / ${total}`);
  await next.click();
  await expect(count).toHaveText(`1 / ${total}`);

  await next.click();
  await expect(count).toHaveText(`2 / ${total}`);

  // Свайп вправо по отзыву — к предыдущему
  await shown.evaluate((card) => {
    const at = (x: number) => new Touch({ identifier: 1, target: card, clientX: x, clientY: 200 });
    card.dispatchEvent(
      new TouchEvent("touchstart", {
        bubbles: true,
        touches: [at(100)],
        changedTouches: [at(100)],
      }),
    );
    card.dispatchEvent(
      new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [at(260)] }),
    );
  });
  await expect(count).toHaveText(`1 / ${total}`);

  const photo = reviews.locator(".review.is-selected .review-photo");
  test.skip((await photo.count()) === 0, "у первого отзыва нет работы");
  const title = (await photo.getAttribute("aria-label"))!.match(/«(.+)»/)![1];
  await photo.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("img", { name: title, exact: true })).toBeVisible();
  // В просмотре только работа этого отзыва — листать к другим нельзя
  await expect(dialog.getByRole("button", { name: "Следующее фото" })).toHaveCount(0);

  // Свайп в просмотре (портал) не листает отзыв под ним
  await dialog.evaluate((box) => {
    const at = (x: number) => new Touch({ identifier: 1, target: box, clientX: x, clientY: 200 });
    box.dispatchEvent(
      new TouchEvent("touchstart", {
        bubbles: true,
        touches: [at(260)],
        changedTouches: [at(260)],
      }),
    );
    box.dispatchEvent(
      new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [at(100)] }),
    );
  });
  await expect(count).toHaveText(`1 / ${total}`);
});

test("ссылка /portfolio?work=<id> открывает работу сразу", async ({ page, request }) => {
  const response = await request.get("/api/portfolio?limit=1&depth=0");
  const [work] = (await response.json()).docs as { id: number; title: string }[];
  test.skip(!work, "в портфолио нет работ");
  await page.goto(`/portfolio?work=${work.id}`);
  await expect(
    page.getByRole("dialog").getByRole("img", { name: work.title, exact: true }),
  ).toBeVisible();
});

test("активный пункт меню подсвечен", async ({ page, isMobile }) => {
  test.skip(isMobile, "на телефоне меню спрятано в бургер");
  await page.goto("/prices");
  await expect(page.locator(".header-nav [aria-current=page]")).toHaveText("Цены");
});

test("бургер только на планшете и телефоне", async ({ page, isMobile }) => {
  await page.goto("/");
  const burger = page.getByRole("button", { name: "Открыть меню" });
  if (isMobile) {
    await expect(burger).toBeVisible();
    await expect(page.locator(".header-nav")).toBeHidden();
    await burger.click();
    await expect(
      page.getByRole("navigation", { name: "Меню" }).getByRole("link", { name: "Вопросы" }),
    ).toBeVisible();
    // Нажатие мимо меню его закрывает
    await page.mouse.click(5, 300);
    await expect(page.getByRole("navigation", { name: "Меню" })).toBeHidden();
  } else {
    await expect(burger).toBeHidden();
    await expect(page.locator(".header-nav")).toBeVisible();
  }
});

test("меню из бургера закрывается при переходе и не открывается само при возврате на страницу", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "бургер только на планшете и телефоне");
  await page.goto("/prices");
  const menu = page.getByRole("navigation", { name: "Меню" });
  await page.getByRole("button", { name: "Открыть меню" }).click();
  await menu.getByRole("link", { name: "Вопросы" }).click();
  await expect(page).toHaveURL(/\/faq$/);
  await expect(menu).toBeHidden();

  // Открыли меню на /faq и ушли кнопкой браузера — без нажатий в шапке
  await page.getByRole("button", { name: "Открыть меню" }).click();
  await expect(menu).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/prices$/);
  await expect(menu).toBeHidden();
  await page.goForward();
  await expect(page).toHaveURL(/\/faq$/);
  await expect(page.locator(".faq-item").first()).toBeVisible();
  await expect(menu).toBeHidden();
});

test("просмотр фото закрывается кликом мимо фото и по Esc, клик по фото приближает", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "проверяем мышью");
  await page.goto("/portfolio");
  const lightbox = page.getByRole("dialog");
  const open = page.locator(".portfolio-card").first();

  await open.click();
  await expect(lightbox).toBeVisible();
  const stage = lightbox.locator(".lightbox-stage");
  await stage.click();
  await expect(stage).toHaveClass(/is-zoomed/);
  await stage.click();
  await expect(stage).not.toHaveClass(/is-zoomed/);

  // Пустое место в углу окна, вне панели, кнопок и фото
  const viewport = page.viewportSize()!;
  await page.mouse.click(4, viewport.height / 2);
  await expect(lightbox).toBeHidden();

  await open.click();
  await expect(lightbox).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(lightbox).toBeHidden();
});

test("«Хочу похожий» в просмотре работы ведёт в заказ с фото в референсах", async ({ page }) => {
  await page.goto("/");
  await page.locator(".gl-piece").click();
  const title = await page.getByRole("dialog").locator(".lightbox-title b").innerText();
  await page.getByRole("dialog").getByRole("button", { name: "Хочу похожий" }).click();

  await expect(page).toHaveURL(/\/order$/);
  await expect(page.locator(".order-references img")).toHaveCount(1);
  await expect(page.locator("textarea").first()).toHaveValue(`Хочу похожий на «${title}»`);

  // Повторно та же работа не дублируется ни в референсах, ни в идее
  await page.goto("/");
  await page.locator(".gl-piece").click();
  await page.getByRole("dialog").getByRole("button", { name: "Хочу похожий" }).click();
  await expect(page).toHaveURL(/\/order$/);
  await expect(page.locator(".order-references img")).toHaveCount(1);
  await expect(page.locator("textarea").first()).toHaveValue(`Хочу похожий на «${title}»`);
});

test("«Хочу похожий» в другой вкладке дописывает работу к идее и референсам открытого заказа", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.locator(".gl-piece").click();
  const first = await page.getByRole("dialog").locator(".lightbox-title b").innerText();
  await page.getByRole("dialog").getByRole("button", { name: "Хочу похожий" }).click();
  await expect(page).toHaveURL(/\/order$/);
  const idea = page.locator("textarea").first();
  await expect(idea).toHaveValue(`Хочу похожий на «${first}»`);

  const other = await context.newPage();
  await other.goto("/");
  // Другая работа — из мозаики «Портфолио» (у работы первого экрана свой просмотр из одного фото)
  await other
    .locator(`.works-mosaic-tile.portfolio-card:not([aria-label="Открыть «${first}»"])`)
    .first()
    .click();
  const dialog = other.getByRole("dialog");
  const second = await dialog.locator(".lightbox-title b").innerText();
  await dialog.getByRole("button", { name: "Хочу похожий" }).click();
  await expect(other).toHaveURL(/\/order$/);

  const both = `Хочу похожий на «${first}»\nХочу похожий на «${second}»`;
  await expect(other.locator("textarea").first()).toHaveValue(both);
  await expect(other.locator(".order-references img")).toHaveCount(2);
  // Первая вкладка с открытым заказом подхватывает изменения без перезагрузки
  await expect(idea).toHaveValue(both);
  await expect(page.locator(".order-references img")).toHaveCount(2);
});

test("вопрос раскрывается по клику", async ({ page }) => {
  await page.goto("/faq");
  const item = page.locator(".faq-item").first();
  await expect(item.locator(".faq-answer")).toBeHidden();
  await item.locator("summary").click();
  await expect(item.locator(".faq-answer")).toBeVisible();
});

test("несуществующая страница — 404 в стиле сайта", async ({ page }) => {
  const response = await page.goto("/takoy-stranicy-net");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Ой, 404" })).toBeVisible();
  await page.locator(".not-found-actions").getByRole("link", { name: "На главную" }).click();
  await expect(page).toHaveURL(/\/$/);
});
