import { expect, test, type Page } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/prices");
});

test("на этикетке уровня цены из админки", async ({ page }) => {
  // Цены из seed; toLocaleString("ru-RU") разделяет разряды неразрывным пробелом
  const price = (level: string) => page.locator(`#level-${level} .level-price`);
  await expect(price("easy")).toContainText(/3\s000 ₽/);
  await expect(price("medium")).toContainText(/6\s000 ₽/);
  await expect(price("hard")).toContainText(/9\s000 ₽/);
  await expect(price("medium")).toContainText(/эскиз \+\s2\s000 ₽/);
});

test("три уровня сложности со шкалой", async ({ page }) => {
  const levels = page.locator(".level");
  await expect(levels).toHaveCount(3);
  await expect(levels.locator(".level-rating .is-on")).toHaveCount(1 + 2 + 3);
});

test("«Заказать» на карточке уровня открывает заявку с этим уровнем", async ({ page }) => {
  await page
    .locator("#level-medium")
    .getByRole("link", { name: /Заказать/ })
    .click();
  await expect(page).toHaveURL(/\/order$/);
  await expect(page.locator('select[name="level"]')).toHaveValue("medium");
});

test("кнопка под «Затрудняешься с определением уровня» сбрасывает выбранный раньше уровень", async ({
  page,
}) => {
  await page
    .locator("#level-medium")
    .getByRole("link", { name: /Заказать/ })
    .click();
  await expect(page.locator('select[name="level"]')).toHaveValue("medium");
  await page.goto("/prices");
  await page.locator(".wall-note").getByRole("link", { name: "Заказать роспись" }).click();
  await expect(page).toHaveURL(/\/order$/);
  await expect(page.locator('select[name="level"]')).toHaveValue("");
});

test("кнопка ведёт к заказу", async ({ page }) => {
  // В шапке тоже есть «Заказать роспись» — берём кнопку из блока в конце страницы
  await page.locator(".wall-note").getByRole("link", { name: "Заказать роспись" }).click();
  await expect(page).toHaveURL(/\/order$/);
});

/* До 900px видна одна карточка уровня, остальные сложены под ней. При переключении карточки
   сдвигаются в стороны — страница не должна ни на миг получать горизонтальный скролл,
   а в покое ни одна карточка, даже скрытая, не выходит за края лэйаута */
test.describe("переключение уровней без горизонтального скролла", () => {
  test.skip(({ isMobile }) => !isMobile, "ряд уровней и свайп — только на узком экране");

  /** Насколько страница шире окна: замер на каждом кадре, пока идёт action и переход после него */
  const maxOverflowDuring = async (page: Page, action: () => Promise<void>) => {
    await page.evaluate(() => {
      const state = { max: 0, running: true };
      Object.assign(window, { __overflow: state });
      const sample = () => {
        state.max = Math.max(state.max, document.documentElement.scrollWidth - window.innerWidth);
        if (state.running) requestAnimationFrame(sample);
      };
      sample();
    });
    await action();
    // Переход закончился — анимаций на странице не осталось
    await page.waitForFunction(() => document.getAnimations().length === 0);
    return page.evaluate(() => {
      const state = (window as unknown as { __overflow: { max: number; running: boolean } })
        .__overflow;
      state.running = false;
      return state.max;
    });
  };

  /** Свайп по выбранной карточке: касание и отпускание со сдвигом dx */
  const swipe = (page: Page, dx: number) =>
    page.evaluate((dx) => {
      const card = document.querySelector(".levels-grid .is-selected")!;
      const at = (x: number) =>
        new Touch({ identifier: 1, target: card, clientX: x, clientY: 300 });
      card.dispatchEvent(
        new TouchEvent("touchstart", {
          bubbles: true,
          touches: [at(200)],
          changedTouches: [at(200)],
        }),
      );
      card.dispatchEvent(
        new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [at(200 + dx)] }),
      );
    }, dx);

  /** Карточки, вылезающие за края лэйаута (скрытые тоже: они остаются в раскладке) */
  const cardsOutsideLayout = (page: Page) =>
    page.evaluate(() => {
      const layout = document.querySelector(".page-layout")!.getBoundingClientRect();
      return [...document.querySelectorAll(".level")]
        .filter((card) => {
          const box = card.getBoundingClientRect();
          return box.left < layout.left - 1 || box.right > layout.right + 1;
        })
        .map((card) => card.id);
    });

  // Телефон и планшет: до 900px карточки сложены в одну ячейку
  for (const width of [412, 800]) {
    test(`кнопки ряда уровней, ширина ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const jump = page.locator(".level-jump");
      // Все переходы: в обе стороны и через уровень
      for (const level of ["Сложный", "Лёгкий", "Сложный", "Средний", "Лёгкий", "Средний"]) {
        const overflow = await maxOverflowDuring(page, () =>
          jump.getByRole("button", { name: new RegExp(level) }).click(),
        );
        expect(overflow, `переход на «${level}»`).toBeLessThanOrEqual(0);
        await expect(jump.getByRole("button", { name: new RegExp(level) })).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        expect(await cardsOutsideLayout(page)).toEqual([]);
      }
    });

    test(`свайп по карточке, ширина ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      // Влево до «Сложного», вправо до «Лёгкого», и лишний свайп за край
      for (const [dx, id] of [
        [-120, "level-hard"],
        [-120, "level-hard"],
        [120, "level-medium"],
        [120, "level-easy"],
        [120, "level-easy"],
      ] as const) {
        const overflow = await maxOverflowDuring(page, () => swipe(page, dx));
        expect(overflow, `свайп ${dx} → ${id}`).toBeLessThanOrEqual(0);
        await expect(page.locator(`#${id}`)).toHaveClass(/is-selected/);
        expect(await cardsOutsideLayout(page)).toEqual([]);
      }
    });
  }
});
