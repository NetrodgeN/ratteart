import { expect, type Page, test } from "./fixtures";

/** Задержать чтение картинок (onload у <img>), пока тест не отпустит их releaseImageLoads */
const holdImageLoads = (page: Page) =>
  page.evaluate(() => {
    const held: (() => void)[] = [];
    let released = 0;
    // Отпускает задержанные, пока всего не отпущено upTo, и возвращает, сколько отпущено за всё время
    Object.assign(window, {
      releaseImages: (upTo: number) => {
        const batch = held.splice(0, Math.max(0, upTo - released));
        released += batch.length;
        batch.forEach((run) => run());
        return released;
      },
    });
    Object.defineProperty(HTMLImageElement.prototype, "onload", {
      configurable: true,
      set(handler: () => void) {
        this.addEventListener("load", () => held.push(() => handler.call(this)));
      },
    });
  });

/** Отпускать задержанные картинки, пока всего не будет отпущено count — по порядку загрузки
    (файл мог ещё не догрузиться в <img> к первому вызову) */
const releaseImageLoads = (page: Page, count: number) =>
  expect
    .poll(() =>
      page.evaluate(
        (upTo) =>
          (window as unknown as { releaseImages: (upTo: number) => number }).releaseImages(upTo),
        count,
      ),
    )
    .toBe(count);

test("приветствие при первом заходе: не закрывается мимо окна, второй раз не показывается", async ({
  page,
}) => {
  await page.goto("/constructor");
  const welcome = page.getByRole("dialog", { name: "Создадим твой чехол?" });
  await expect(welcome).toBeVisible();

  // Клик по затемнению и Esc окно не закрывают
  await page.mouse.click(5, 5);
  await page.keyboard.press("Escape");
  await expect(welcome).toBeVisible();

  await welcome.getByRole("button", { name: "Начать без изображения" }).click();
  await expect(welcome).toBeHidden();

  await page.reload();
  await expect(page.locator(".constructor")).toBeVisible();
  await expect(welcome).toBeHidden();
});

test("приветствие: «Загрузить изображение» кладёт картинку на чехол", async ({ page }) => {
  await page.goto("/constructor");
  const welcome = page.getByRole("dialog", { name: "Создадим твой чехол?" });

  const chooser = page.waitForEvent("filechooser");
  await welcome.getByRole("button", { name: "Загрузить изображение" }).click();
  await (await chooser).setFiles("public/portfolio/work-01.jpg");

  await expect(welcome).toBeHidden();
  await expect(page.locator(".preview-empty")).toBeHidden();
});

test("щипок двумя пальцами масштабирует и вращает картинку одним шагом отмены", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "жест для сенсорного экрана");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  const hit = page.locator(".layer-hit");
  await expect(hit).toHaveCount(1);

  const readLayer = () =>
    hit.evaluate((rect) => ({
      width: Number(rect.getAttribute("width")),
      rotation: Number(rect.getAttribute("transform")!.match(/rotate\(([-\d.]+)/)![1]),
    }));
  const before = await readLayer();

  // Настоящий мультитач через CDP: два пальца расходятся с 80 до 120 px и поворачиваются на 30°
  const box = (await page.locator(".case-canvas").boundingBox())!;
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const fingers = (radius: number, deg: number) => {
    const dx = radius * Math.cos((deg * Math.PI) / 180);
    const dy = radius * Math.sin((deg * Math.PI) / 180);
    return [
      { x: center.x - dx, y: center.y - dy, id: 0 },
      { x: center.x + dx, y: center.y + dy, id: 1 },
    ];
  };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(40, 0) });
  for (let step = 1; step <= 10; step++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: fingers(40 + step * 2, step * 3),
    });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  const after = await readLayer();
  expect(after.width / before.width).toBeCloseTo(1.5, 1);
  expect(after.rotation).toBeCloseTo(30, 0);
  // Страница при этом не масштабировалась
  expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);

  await page.getByRole("button", { name: "Отменить (Ctrl+Z)" }).click();
  expect(await readLayer()).toEqual(before);
});

test("«Скачать превью» недоступна, пока на чехле нет картинок", async ({ page, isMobile }) => {
  test.skip(isMobile, "на телефоне кнопки нет");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  const download = page.getByRole("button", { name: "Скачать превью" });
  await expect(download).toBeDisabled();
  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  await expect(download).toBeEnabled();
});

test("вырез под камеру откреплён по умолчанию, закрепляется булавкой", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "на телефоне настройки выреза в шторке");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  const controls = page.locator(".constructor-panel");
  // Раздел выреза свёрнут, пока его не открыть
  await controls.getByRole("button", { name: "Вырез под камеру" }).click();
  const pin = controls.getByRole("button", { name: "Закрепить" });
  await expect(pin).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".camera-hit")).toHaveCount(1);
  await expect(controls.getByRole("radio").first()).toBeEnabled();
  await expect(controls.locator("input[type=range]").first()).toBeEnabled();

  await pin.click();
  await expect(controls.getByRole("button", { name: "Закреплён" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator(".camera-hit")).toHaveCount(0);
  await expect(controls.getByRole("radio").first()).toBeDisabled();
  await expect(controls.locator("input[type=range]").first()).toBeDisabled();
});

test("кнопки «Закрепить» и «Вспышка» одного размера в обоих состояниях, подсказка — при наведении", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "на телефоне подсказка всегда рядом с кнопкой");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  const controls = page.locator(".constructor-panel");
  await controls.getByRole("button", { name: "Вырез под камеру" }).click();
  const pin = controls.getByRole("button", { name: /^Закреп/ });
  const flash = controls.getByRole("button", { name: "Вспышка", exact: true });
  const size = async (button: typeof pin) => {
    const box = await button.boundingBox();
    return { width: box?.width, height: box?.height };
  };
  const initial = await size(pin);
  expect(await size(flash)).toEqual(initial);
  // В ряд: вспышка слева, булавка справа
  const [flashBox, pinBox] = [await flash.boundingBox(), await pin.boundingBox()];
  expect(flashBox!.y).toBe(pinBox!.y);
  expect(flashBox!.x + flashBox!.width).toBeLessThan(pinBox!.x);

  const hint = controls.getByText("Добавить вырез, если вспышка отдельно от камеры");
  await expect(hint).toBeHidden();
  await flash.hover();
  await expect(hint).toBeVisible();

  await flash.click();
  await expect(flash).toHaveAttribute("aria-pressed", "true");
  // Подсказка говорит, что сделает нажатие
  await expect(controls.getByText("Убрать вырез под вспышку")).toBeVisible();
  await pin.hover();
  await expect(controls.getByText("Зафиксировать вырез и вспышку")).toBeVisible();
  await pin.click();
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await expect(controls.getByText("Открепить, чтобы снова двигать")).toBeVisible();
  // Закреплено: кнопка вспышки выключена, подсказка объясняет почему
  const box = (await flash.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(controls.getByText("Сначала открепи вырез")).toBeVisible();
  // Нажатая кнопка сдвигается, размер от этого не меняется
  expect(await size(pin)).toEqual(initial);
  expect(await size(flash)).toEqual(initial);
});

test("вспышка: добавляется рядом с вырезом, убирается Delete, возвращается отменой, закрепляется булавкой", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  // На десктопе — раздел выреза в панели, на телефоне — шторка «Вырез» из нижнего меню
  const controls = isMobile
    ? page.locator(".bottom-sheet.is-open")
    : page.locator(".constructor-panel");
  if (isMobile)
    await page
      .getByRole("toolbar", { name: "Инструменты конструктора" })
      .getByRole("button", { name: "Вырез" })
      .click();
  else await controls.getByRole("button", { name: "Вырез под камеру" }).click();

  const toggle = controls.getByRole("button", { name: "Вспышка", exact: true });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".flash-hit")).toHaveCount(0);

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".flash-hit")).toHaveCount(1);
  // Новая вспышка сразу выделена
  await expect(page.locator(".selection-box")).toHaveCount(1);
  if (!isMobile) await expect(controls.getByText("Диаметр вспышки")).toBeVisible();

  await page.keyboard.press("Delete");
  await expect(page.locator(".flash-hit")).toHaveCount(0);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");

  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.locator(".flash-hit")).toHaveCount(1);

  await controls.getByRole("button", { name: "Закрепить" }).click();
  await expect(page.locator(".flash-hit")).toHaveCount(0);
  await expect(toggle).toBeDisabled();
  if (isMobile) await expect(controls.getByText("Сначала открепи вырез")).toBeVisible();
});

test("на чехол можно положить только одну картинку", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  const input = page.locator(".constructor-preview input[type=file]");
  await input.setInputFiles("public/portfolio/work-01.jpg");
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  await input.setInputFiles("public/portfolio/work-01.jpg");
  await expect(page.locator(".constructor-message")).toContainText("только одну картинку");
  await expect(page.locator(".layer-hit")).toHaveCount(1);
});

test("«Заменить» ставит новую картинку на место выбранной", async ({ page, isMobile }) => {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  const image = page.locator(".preview-stage .case-canvas image").first();
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  const before = await image.getAttribute("href");

  const tools = isMobile
    ? page.getByRole("toolbar", { name: "Инструменты конструктора" })
    : page.locator(".image-tools");
  const chooser = page.waitForEvent("filechooser");
  await tools.getByRole("button", { name: "Заменить" }).click();
  await (await chooser).setFiles("public/portfolio/work-02.jpg");

  await expect(image).not.toHaveAttribute("href", before!);
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  await expect(page.locator(".constructor-message")).toHaveCount(0);
});

test("пустой чехол целиком открывает выбор файла", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await expect(page.getByText("Перетащи сюда картинку или нажми, чтобы выбрать")).toBeVisible();
  const surface = page.getByRole("button", { name: "Выбрать картинку" });
  // Нажатие у нижнего края чехла, далеко от подписи и выреза. С повтором: до гидратации
  // (и пока рабочий макет читается из браузера) нажатие ничего не открывает
  await expect(async () => {
    const box = (await surface.boundingBox())!;
    const chooser = page.waitForEvent("filechooser", { timeout: 2000 });
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 20);
    await (await chooser).setFiles("public/portfolio/work-01.jpg");
  }).toPass();
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  await expect(surface).toHaveCount(0);
});

test("картинку на холсте можно выбрать с клавиатуры", async ({ page, isMobile }) => {
  test.skip(isMobile, "на телефоне инструменты картинки в нижнем меню");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  const tools = page.getByRole("toolbar", { name: "Инструменты картинки" });
  await expect(tools).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(tools).toBeHidden();

  // Tab с «Отменить» ведёт к картинке на холсте: фокус выделяет её, следующий Tab — её инструменты
  await page.getByRole("button", { name: /^Отменить/ }).focus();
  await page.keyboard.press("Tab");
  await expect(tools).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(tools.getByRole("button", { name: "Заменить" })).toBeFocused();

  // После Escape фокус остаётся на картинке — Enter выделяет её снова
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Escape");
  await expect(tools).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(tools).toBeVisible();
});

test("картинка, дочитанная после правки выреза, не откатывает эту правку", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "настройки выреза в шторке");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  // Чтение картинки задерживаем, пока тест его не отпустит: сначала клиент меняет форму выреза
  await holdImageLoads(page);
  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  await page.getByRole("button", { name: "Вырез под камеру" }).click();
  await page.getByRole("radio", { name: "Круглый блок" }).click();
  await expect(page.locator(".layer-hit")).toHaveCount(0);
  await releaseImageLoads(page, 1);
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  await expect(page.getByRole("radio", { name: "Круглый блок" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

test("«Отменить», пока читается картинка для замены, отменяет замену", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "настройки выреза в шторке");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  const image = page.locator(".preview-stage .case-canvas image").first();
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  const before = await image.getAttribute("href");
  // Шаг, который отменим: после отмены макет другой, хотя id картинки тот же
  await page.getByRole("button", { name: "Вырез под камеру" }).click();
  await page.getByRole("radio", { name: "Круглый блок" }).click();

  await holdImageLoads(page);
  const chooser = page.waitForEvent("filechooser");
  await page.locator(".image-tools").getByRole("button", { name: "Заменить" }).click();
  await (await chooser).setFiles("public/portfolio/work-02.jpg");
  await page.keyboard.press("Control+z");
  await releaseImageLoads(page, 1);

  await expect(page.locator(".constructor-message")).toContainText("«Заменить» ещё раз");
  await expect(image).toHaveAttribute("href", before!);
  await expect(page.getByRole("radio", { name: "Круглый блок" })).toHaveAttribute(
    "aria-checked",
    "false",
  );
});

test("пока читается картинка для замены, заказать, скачать и сохранить вариант нельзя", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "на телефоне при выбранной картинке в нижнем меню её инструменты");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  const order = page.getByRole("button", { name: "Заказать с этим рисунком" });
  const download = page.getByRole("button", { name: "Скачать превью" });
  const saveVariant = page
    .locator(".constructor-panel")
    .getByRole("button", { name: "Сохранить вариант" });
  const image = page.locator(".preview-stage .case-canvas image").first();
  const before = await image.getAttribute("href");
  await expect(order).toBeEnabled();
  await expect(saveVariant).toBeEnabled();

  // Иначе в заказ, превью и вариант ушла бы старая картинка, а новая дочиталась бы впустую
  await holdImageLoads(page);
  const chooser = page.waitForEvent("filechooser");
  await page.locator(".image-tools").getByRole("button", { name: "Заменить" }).click();
  await (await chooser).setFiles("public/portfolio/work-02.jpg");
  await expect(order).toBeDisabled();
  await expect(download).toBeDisabled();
  await expect(saveVariant).toBeDisabled();

  await releaseImageLoads(page, 1);
  await expect(image).not.toHaveAttribute("href", before!);
  await expect(order).toBeEnabled();
  await expect(download).toBeEnabled();
  await expect(saveVariant).toBeEnabled();
});

test("картинка, которой не хватило места после чтения, не создаёт шаг истории", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "кнопки «Отменить» на телефоне те же, но выделение — в нижнем меню");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await holdImageLoads(page);
  const input = page.locator(".constructor-preview input[type=file]");
  // Обе начинают читаться на пустом холсте, место одно
  await input.setInputFiles("public/portfolio/work-01.jpg");
  await input.setInputFiles("public/portfolio/work-02.jpg");
  await releaseImageLoads(page, 2);
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  // Дочитанная последней вторая не поместилась — подсказка, а выделена первая
  await expect(page.locator(".constructor-message")).toBeVisible();
  await expect(page.getByRole("toolbar", { name: "Инструменты картинки" })).toBeVisible();
  // Одна отмена убирает картинку: лишнего пустого шага нет
  await page.getByRole("button", { name: /^Отменить/ }).click();
  await expect(page.locator(".layer-hit")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Отменить/ })).toBeDisabled();
});

test("картинка, которой не хватило места после чтения, не сбрасывает «Повторить»", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "настройки выреза в шторке");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await holdImageLoads(page);
  const input = page.locator(".constructor-preview input[type=file]");
  // Обе начинают читаться на пустом холсте, место одно; первая встаёт сразу
  await input.setInputFiles("public/portfolio/work-01.jpg");
  await input.setInputFiles("public/portfolio/work-02.jpg");
  await releaseImageLoads(page, 1);
  await expect(page.locator(".layer-hit")).toHaveCount(1);

  // Правка выреза и её отмена: появляется что повторить
  await page.getByRole("button", { name: "Вырез под камеру" }).click();
  await page.getByRole("radio", { name: "Круглый блок" }).click();
  const redo = page.getByRole("button", { name: /^Повторить/ });
  await page.getByRole("button", { name: /^Отменить/ }).click();
  await expect(redo).toBeEnabled();

  // Вторая дочиталась, но места нет — история не трогается
  await releaseImageLoads(page, 2);
  await expect(page.locator(".constructor-message")).toBeVisible();
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  await expect(redo).toBeEnabled();
  await redo.click();
  await expect(page.getByRole("radio", { name: "Круглый блок" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

test("клик по вырезу на холсте раскрывает его настройки в панели", async ({ page, isMobile }) => {
  test.skip(isMobile, "на телефоне настройки выреза в шторке");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  const toggle = page
    .locator(".constructor-panel")
    .getByRole("button", { name: "Вырез под камеру" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.locator(".camera-hit").click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("radiogroup", { name: "Форма выреза" })).toBeVisible();
});

test("варианты: сохранённый остаётся после перезагрузки и открывается, удалённый не возвращается", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  // На десктопе варианты в карточке справа, на телефоне — в шторке из нижнего меню
  const panel = isMobile ? page.locator(".variants-sheet") : page.locator(".constructor-panel");
  const openPanel = async () => {
    if (isMobile)
      await page
        .getByRole("toolbar", { name: "Инструменты конструктора" })
        .getByRole("button", { name: "Варианты" })
        .click();
  };
  const save = panel.getByRole("button", { name: "Сохранить вариант" });
  const variants = panel.locator(".variant");

  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  // На телефоне после загрузки картинка выбрана и в нижнем меню её инструменты — возвращаем общие
  if (isMobile)
    await page
      .getByRole("toolbar", { name: "Инструменты конструктора" })
      .getByRole("button", { name: "Готово" })
      .click();
  await openPanel();
  await save.click();
  await expect(variants).toHaveCount(1);

  // Рабочий макет переживает перезагрузку: убираем картинку с холста, чтобы вернуть её мог только вариант
  await page.locator(".layer-hit").click();
  await page.keyboard.press("Delete");
  await expect(page.locator(".layer-hit")).toHaveCount(0);
  await expect.poll(async () => (await storedDraft(page))?.layers.length).toBe(0);

  await page.reload();
  await constructorReady(page);
  await expect(page.locator(".layer-hit")).toHaveCount(0);
  await openPanel();
  await expect(variants).toHaveCount(1);
  await panel.getByRole("button", { name: "Открыть вариант 1" }).click();
  await expect(page.locator(".layer-hit")).toHaveCount(1);

  await panel.getByRole("button", { name: "Удалить вариант 1" }).click();
  await expect(variants).toHaveCount(0);
  await page.reload();
  await openPanel();
  await expect(save).toBeVisible();
  await expect(variants).toHaveCount(0);
});

test("зеркало — кнопкой под чехлом", async ({ page, isMobile }) => {
  test.skip(isMobile, "на телефоне зеркало в нижнем меню");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  const flip = page.locator(".image-tools").getByRole("button", { name: "Зеркало" });
  await expect(flip).toBeEnabled();
  await flip.click();
  await expect(page.locator(".case-canvas image[transform='scale(-1 1)']").first()).toBeAttached();
});

test("масштаб и поворот выбранной картинки ползунками, поворот сбрасывается в 0°", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  const tools = isMobile
    ? page.getByRole("toolbar", { name: "Инструменты конструктора" })
    : page.locator(".preview-context");
  const scaleButton = tools.getByRole("button", { name: "Масштаб" });
  // Кнопка появляется (под чехлом или в нижнем меню) только при выбранной картинке
  await expect(scaleButton).toHaveCount(0);

  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  const hit = page.locator(".layer-hit");
  await expect(hit).toHaveCount(1);
  const width = async () => Number(await hit.getAttribute("width"));
  const before = await width();

  await scaleButton.click();
  const scale = page.getByRole("slider", { name: "Масштаб" });
  await scale.fill("50");
  expect(await width()).toBeCloseTo(before / 2, 1);

  await tools.getByRole("button", { name: "Поворот" }).click();
  const rotate = page.getByRole("slider", { name: "Поворот" });
  await rotate.fill("-90");
  await expect(hit).toHaveAttribute("transform", /rotate\(270\)/);
  await page.getByRole("button", { name: "Сбросить" }).click();
  await expect(hit).toHaveAttribute("transform", /rotate\(0\)/);
  await expect(rotate).toHaveValue("0");
});

test("нижнее меню на телефоне: при выбранной картинке — её инструменты, «Готово» возвращает общие", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "нижнее меню только на телефоне");
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  const toolbar = page.getByRole("toolbar", { name: "Инструменты конструктора" });
  const labels = () => toolbar.getByRole("button").allInnerTexts();
  await expect(toolbar.getByRole("button", { name: "Скачать" })).toBeDisabled();
  expect(await labels()).toEqual(["Вырез", "Варианты", "Скачать", "Заказать"]);

  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  await expect(toolbar.getByRole("button", { name: "Готово" })).toBeVisible();
  expect(await labels()).toEqual([
    "Заменить",
    "Масштаб",
    "Поворот",
    "Зеркало",
    "Удалить",
    "Готово",
  ]);
  // Под чехлом на телефоне инструментов нет — только в нижнем меню
  await expect(page.locator(".image-tools").getByRole("button", { name: "Зеркало" })).toBeHidden();

  await toolbar.getByRole("button", { name: "Готово" }).click();
  await expect(toolbar.getByRole("button", { name: "Скачать" })).toBeEnabled();
});

/* --- Рабочий макет: сохраняется в браузере (IndexedDB) --- */

/** Рабочий макет из IndexedDB браузера: в него пишет автосохранение конструктора */
const storedDraft = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ layers: { cx: number; rotation: number }[] } | undefined>((resolve, reject) => {
        const open = indexedDB.open("che-hole");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const get = open.result
            .transaction("constructor-draft")
            .objectStore("constructor-draft")
            .get("current");
          get.onsuccess = () => {
            open.result.close();
            resolve(get.result);
          };
        };
      }),
  );

/** Положение, размер и поворот картинки на холсте */
const layerBox = (page: Page) =>
  page
    .locator(".layer-hit")
    .evaluate((rect) =>
      ["transform", "x", "y", "width", "height"].map((name) => rect.getAttribute(name)),
    );

/** Конструктор прочитал рабочий макет и доступен */
const constructorReady = (page: Page) =>
  expect(page.locator(".constructor-preview input[type=file]")).toBeAttached();

test("рабочий макет переживает обновление страницы, история отмены — нет", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");

  // Пустой конструктор после обновления остаётся пустым
  await constructorReady(page);
  await page.reload();
  await constructorReady(page);
  await expect(page.locator(".layer-hit")).toHaveCount(0);

  await page
    .locator(".constructor-preview input[type=file]")
    .setInputFiles("public/portfolio/work-01.jpg");
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  // После загрузки картинка выбрана: двигаем стрелками и поворачиваем ползунком
  for (let step = 0; step < 3; step++) await page.keyboard.press("Shift+ArrowRight");
  const tools = isMobile
    ? page.getByRole("toolbar", { name: "Инструменты конструктора" })
    : page.locator(".image-tools");
  await tools.getByRole("button", { name: "Поворот" }).click();
  await page.getByRole("slider", { name: "Поворот" }).fill("-90");
  await expect(page.locator(".layer-hit")).toHaveAttribute("transform", /rotate\(270\)/);
  const before = await layerBox(page);

  // Автосохранение срабатывает через полсекунды после последнего изменения
  await expect.poll(async () => (await storedDraft(page))?.layers[0]?.rotation).toBe(270);
  await page.reload();
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  expect(await layerBox(page)).toEqual(before);
  await expect(page.getByRole("button", { name: "Отменить (Ctrl+Z)" })).toBeDisabled();
});

test("превью макета в заказе открывает его в конструкторе, правки возвращаются в заказ", async ({
  page,
  isMobile,
}) => {
  // 1×1 красный пиксель
  const pixel =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";
  const design = {
    phone: { width: 71.5, height: 147.6, radius: 10, frame: 3 },
    camera: { shape: "square", x: 6, y: 6, width: 30, height: 30, radius: 8 },
    layers: [
      {
        id: "l1",
        name: "dot",
        src: pixel,
        naturalWidth: 1,
        naturalHeight: 1,
        cx: 35,
        cy: 90,
        width: 40,
        height: 40,
        rotation: 30,
        flipX: true,
      },
    ],
  };
  const variants = [
    { id: "v1", design },
    { id: "v2", design: { ...design, layers: [] } },
  ];
  const stored = (key: string) =>
    page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? "null"), key);
  const addToOrder = () =>
    isMobile
      ? page
          .getByRole("toolbar", { name: "Инструменты конструктора" })
          .getByRole("button", { name: "Заказать" })
          .click()
      : page.getByRole("button", { name: "Заказать с этим рисунком" }).click();

  // Флага constructor-welcome-seen нет: с макетом приветствие всё равно не показывается
  await page.goto("/order");
  await page.evaluate(
    ([order, saved]) => {
      localStorage.setItem("constructor-order-design", JSON.stringify(order));
      localStorage.setItem("constructor-variants", JSON.stringify(saved));
    },
    [design, variants],
  );
  await page.reload();

  const preview = page.getByRole("link", { name: "Открыть макет в конструкторе" });
  await preview.click();
  await expect(page).toHaveURL(/\/constructor$/);
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  await expect(page.getByRole("dialog", { name: "Создадим твой чехол?" })).toBeHidden();
  await expect(page.locator(".layer-hit")).toHaveAttribute("transform", /rotate\(30\)/);

  // Без правок в заказ возвращается тот же макет
  await addToOrder();
  await expect(page).toHaveURL(/\/order$/);
  expect(await stored("constructor-order-design")).toEqual(design);

  // С клавиатуры ссылка работает так же; правка переживает обновление страницы и попадает в заказ
  await preview.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/constructor$/);
  await page.locator(".layer-hit").click();
  await page.keyboard.press("Shift+ArrowRight");
  await expect.poll(async () => (await storedDraft(page))?.layers[0]?.cx).toBe(40);
  const edited = await layerBox(page);
  await page.reload();
  await expect(page.locator(".layer-hit")).toHaveCount(1);
  expect(await layerBox(page)).toEqual(edited);

  await addToOrder();
  await expect(page).toHaveURL(/\/order$/);
  expect(await stored("constructor-order-design")).toEqual({
    ...design,
    layers: [{ ...design.layers[0], cx: 40 }],
  });
  // Варианты вход из заказа не трогает
  expect(await stored("constructor-variants")).toEqual(variants);
});
