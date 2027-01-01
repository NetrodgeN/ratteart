import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "./fixtures";

/* Контракт холста чехла (CaseCanvas): что видит и делает клиент, без привязки к внутреннему устройству.
   Опирается только на DOM-классы (.layer-hit, .handle-*, .camera-hit, .case-guide, .case-base, .case-outline)
   и на атрибуты области захвата картинки: translate(cx cy) rotate(r), width, height — всё в мм. */

/** 1×1 красный пиксель */
const RED =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

const phone = { width: 78, height: 163.4, radius: 11, frame: 3 };
const camera = { shape: "square", x: 5, y: 5, width: 35, height: 35, radius: 9 };

const layer = (place: {
  cx: number;
  cy: number;
  width: number;
  height: number;
  rotation?: number;
}) => ({
  id: "l1",
  name: "red",
  src: RED,
  naturalWidth: 1,
  naturalHeight: 1,
  rotation: 0,
  flipX: false,
  ...place,
});

type Design = {
  phone: typeof phone;
  camera: typeof camera;
  layers: ReturnType<typeof layer>[];
  flash?: { cx: number; cy: number; diameter: number };
};

/** Конструктор с заданным рабочим макетом: пишем его в IndexedDB (как автосохранение) и перезагружаем страницу */
async function openWithDesign(page: Page, design: Design) {
  await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
  await page.goto("/constructor");
  // Макет прочитан — значит, база и хранилище уже созданы приложением
  await expect(page.locator(".constructor-preview input[type=file]")).toBeAttached();
  await page.evaluate(
    (value) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("che-hole");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const transaction = open.result.transaction("constructor-draft", "readwrite");
          transaction.objectStore("constructor-draft").put(value, "current");
          transaction.oncomplete = () => {
            open.result.close();
            resolve();
          };
          transaction.onerror = () => reject(transaction.error);
        };
      }),
    design,
  );
  await page.reload();
  await expect(page.locator(".layer-hit")).toHaveCount(design.layers.length);
}

/** Положение картинки из области захвата, мм */
const readLayer = (page: Page) =>
  page.locator(".layer-hit").evaluate((rect) => {
    const [, cx, cy, rotation] = rect
      .getAttribute("transform")!
      .match(/translate\(([-\d.e]+)[ ,]+([-\d.e]+)\) rotate\(([-\d.e]+)\)/)!
      .map(Number);
    return {
      cx,
      cy,
      rotation,
      width: Number(rect.getAttribute("width")),
      height: Number(rect.getAttribute("height")),
    };
  });

/** Перевод мм холста в пиксели экрана: по основе чехла (без обводки, её размер — ровно phone.width × phone.height) */
async function screen(page: Page) {
  const box = (await page.locator(".case-canvas .case-base").boundingBox())!;
  const pxPerMm = box.width / phone.width;
  return {
    pxPerMm,
    at: (x: number, y: number) => ({ x: box.x + x * pxPerMm, y: box.y + y * pxPerMm }),
  };
}

const center = async (page: Page, selector: string) => {
  const box = (await page.locator(selector).first().boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** Центр нижней правой ручки ресайза: из двух ручек nwse — та, что ниже */
const bottomRightHandle = (page: Page) =>
  page.locator(".handle-nwse").evaluateAll((nodes) => {
    const boxes = nodes.map((node) => node.getBoundingClientRect());
    const box = boxes.reduce((lowest, item) => (item.y > lowest.y ? item : lowest));
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });

async function drag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  release = true,
) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  if (release) await page.mouse.up();
}

const undo = (page: Page) => page.getByRole("button", { name: "Отменить (Ctrl+Z)" }).click();

test.describe("холст чехла мышью", () => {
  test.skip(({ isMobile }) => isMobile, "мышь — на десктопе; щипок проверяет constructor.spec.ts");

  const small = { phone, camera, layers: [layer({ cx: 30, cy: 110, width: 30, height: 20 })] };

  test("клик по картинке выделяет её ручками, клик мимо снимает выделение", async ({ page }) => {
    await openWithDesign(page, small);
    await expect(page.locator(".handle")).toHaveCount(0);

    await page.locator(".layer-hit").click();
    await expect(page.locator(".handle-nwse, .handle-nesw")).toHaveCount(4);
    await expect(page.locator(".handle-rotate")).toHaveCount(1);
    // Призрак показывает края картинки за чехлом
    await expect(page.locator(".case-ghost")).toHaveCount(1);

    const { at } = await screen(page);
    const empty = at(60, 40);
    await page.mouse.click(empty.x, empty.y);
    await expect(page.locator(".handle")).toHaveCount(0);
    await expect(page.locator(".case-ghost")).toHaveCount(0);
  });

  test("перетаскивание двигает картинку на столько же мм, «Отменить» возвращает одним шагом", async ({
    page,
  }) => {
    await openWithDesign(page, small);
    const before = await readLayer(page);
    const { pxPerMm } = await screen(page);
    const start = await center(page, ".layer-hit");

    await drag(page, start, { x: start.x + 40, y: start.y - 30 });
    const after = await readLayer(page);
    expect(after.cx - before.cx).toBeCloseTo(40 / pxPerMm, 1);
    expect(after.cy - before.cy).toBeCloseTo(-30 / pxPerMm, 1);
    expect({ width: after.width, height: after.height, rotation: after.rotation }).toEqual({
      width: before.width,
      height: before.height,
      rotation: before.rotation,
    });

    await undo(page);
    expect(await readLayer(page)).toEqual(before);
  });

  test("движение перед отпусканием не теряется, даже если кадр экрана ещё не наступил", async ({
    page,
  }) => {
    await openWithDesign(page, small);
    const before = await readLayer(page);
    const { pxPerMm } = await screen(page);
    const start = await center(page, ".layer-hit");
    // Движения применяются раз в кадр: без кадров до отпускания доживает только отложенное движение
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
    });

    await drag(page, start, { x: start.x + 40, y: start.y - 30 });
    const after = await readLayer(page);
    expect(after.cx - before.cx).toBeCloseTo(40 / pxPerMm, 1);
    expect(after.cy - before.cy).toBeCloseTo(-30 / pxPerMm, 1);

    await undo(page);
    expect(await readLayer(page)).toEqual(before);
    await page.getByRole("button", { name: "Повторить (Ctrl+Y)" }).click();
    expect(await readLayer(page)).toEqual(after);
  });

  test("«Отменить» во время перетаскивания обрывает его: отложенное и следующие движения картинку не двигают", async ({
    page,
  }) => {
    await openWithDesign(page, small);
    const before = await readLayer(page);
    const start = await center(page, ".layer-hit");

    await drag(page, start, { x: start.x + 40, y: start.y - 30 }, false);
    await expect.poll(async () => (await readLayer(page)).cx).not.toBe(before.cx);
    // Следующее движение остаётся отложенным: кадров больше нет
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
    });
    await page.mouse.move(start.x + 60, start.y - 50, { steps: 2 });
    await page.keyboard.press("Control+z");
    await expect.poll(() => readLayer(page)).toEqual(before);

    await page.mouse.move(start.x + 80, start.y - 70, { steps: 2 });
    await page.mouse.up();
    expect(await readLayer(page)).toEqual(before);
  });

  test("Ctrl+Z до первого кадра перетаскивания отменяет само перетаскивание, а не прошлый шаг", async ({
    page,
  }) => {
    await openWithDesign(page, small);
    await page.locator(".layer-hit").click();
    await page.keyboard.press("ArrowRight");
    const nudged = await readLayer(page);
    const start = await center(page, ".layer-hit");
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
    });

    await drag(page, start, { x: start.x + 40, y: start.y - 30 }, false);
    await page.keyboard.press("Control+z");
    await expect.poll(() => readLayer(page)).toEqual(nudged);
    await page.mouse.up();
    expect(await readLayer(page)).toEqual(nudged);
  });

  test("Delete до первого кадра перетаскивания отменяется одним Ctrl+Z", async ({ page }) => {
    await openWithDesign(page, small);
    const start = await center(page, ".layer-hit");
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
    });

    await drag(page, start, { x: start.x + 40, y: start.y - 30 }, false);
    await page.keyboard.press("Delete");
    await page.mouse.up();
    await expect(page.locator(".layer-hit")).toHaveCount(0);
    await page.keyboard.press("Control+z");
    await expect(page.locator(".layer-hit")).toHaveCount(1);
  });

  test("центр картинки примагничивается к центру чехла, направляющие видны только во время перетаскивания", async ({
    page,
  }) => {
    await openWithDesign(page, small);
    const before = await readLayer(page);
    const { pxPerMm } = await screen(page);
    const start = await center(page, ".layer-hit");
    // На 3 px мимо центра по обеим осям — в пределах примагничивания
    const to = {
      x: start.x + (phone.width / 2 - before.cx) * pxPerMm + 3,
      y: start.y + (phone.height / 2 - before.cy) * pxPerMm - 3,
    };

    await drag(page, start, to, false);
    await expect(page.locator(".case-guide")).toHaveCount(2);
    await page.mouse.up();
    await expect(page.locator(".case-guide")).toHaveCount(0);

    const after = await readLayer(page);
    expect(after.cx).toBeCloseTo(phone.width / 2, 5);
    expect(after.cy).toBeCloseTo(phone.height / 2, 5);
  });

  test("угловая ручка меняет размер с сохранением пропорций, противоположный угол стоит на месте", async ({
    page,
  }) => {
    await openWithDesign(page, small);
    await page.locator(".layer-hit").click();
    const before = await readLayer(page);
    const { pxPerMm } = await screen(page);
    const corner = await bottomRightHandle(page);

    await drag(page, corner, { x: corner.x + 60, y: corner.y + 40 });
    const after = await readLayer(page);
    expect(after.width / after.height).toBeCloseTo(before.width / before.height, 3);
    expect(after.width).toBeGreaterThan(before.width + 30 / pxPerMm);
    expect(after.cx - after.width / 2).toBeCloseTo(before.cx - before.width / 2, 3);
    expect(after.cy - after.height / 2).toBeCloseTo(before.cy - before.height / 2, 3);
  });

  test("угловая ручка с Shift меняет ширину и высоту независимо", async ({ page }) => {
    await openWithDesign(page, small);
    await page.locator(".layer-hit").click();
    const before = await readLayer(page);
    const { pxPerMm } = await screen(page);
    const corner = await bottomRightHandle(page);

    await page.keyboard.down("Shift");
    await drag(page, corner, { x: corner.x + 40, y: corner.y });
    await page.keyboard.up("Shift");
    const after = await readLayer(page);
    expect(after.width - before.width).toBeCloseTo(40 / pxPerMm, 1);
    expect(after.height).toBeCloseTo(before.height, 1);
  });

  test("ручка поворота вращает картинку, с Shift — шагом 15°", async ({ page }) => {
    await openWithDesign(page, small);
    await page.locator(".layer-hit").click();
    const middle = await center(page, ".layer-hit");

    // Ручку тянем вправо от центра картинки — это 90°
    await drag(page, await center(page, ".handle-rotate"), { x: middle.x + 100, y: middle.y });
    expect((await readLayer(page)).rotation).toBeCloseTo(90, 0);

    // Чуть ниже горизонтали (≈104°): с Shift угол округляется до 105°
    const aim = {
      x: middle.x + 100 * Math.cos((10 * Math.PI) / 180),
      y: middle.y + 100 * Math.sin((10 * Math.PI) / 180) + 7,
    };
    await page.keyboard.down("Shift");
    await drag(page, await center(page, ".handle-rotate"), aim);
    await page.keyboard.up("Shift");
    const snapped = (await readLayer(page)).rotation;
    expect(snapped % 15).toBe(0);
    expect(snapped).toBeGreaterThan(90);
  });

  test("вырез под камеру перетаскивается и не заходит на рамку чехла", async ({ page }) => {
    await openWithDesign(page, small);
    const { pxPerMm } = await screen(page);
    const hit = page.locator(".camera-hit");
    const readCamera = () =>
      hit.evaluate((rect) => ({
        x: Number(rect.getAttribute("x")),
        y: Number(rect.getAttribute("y")),
      }));
    const before = await readCamera();
    const start = await center(page, ".camera-hit");

    // Не к оси чехла: там вырез примагничивается
    await drag(page, start, { x: start.x + 6 * pxPerMm, y: start.y + 20 * pxPerMm });
    // Выделен вырез, а не картинка: рамка вокруг выреза без ручек
    await expect(page.locator(".selection-box")).toHaveCount(1);
    await expect(page.locator(".handle")).toHaveCount(0);
    const moved = await readCamera();
    expect(moved.x - before.x).toBeCloseTo(6, 0);
    expect(moved.y - before.y).toBeCloseTo(20, 0);

    const now = await center(page, ".camera-hit");
    await drag(page, now, { x: now.x - 400, y: now.y - 400 });
    // Вырез упирается в рамку: до края чехла остаются рамка 3 мм и бортик выреза 1.2 мм
    const inset = phone.frame + 1.2;
    const clamped = await readCamera();
    expect(clamped.x).toBeCloseTo(before.x - camera.x + inset, 1);
    expect(clamped.y).toBeCloseTo(before.y - camera.y + inset, 1);
  });

  test("вспышка, удалённая клавишей Delete посреди перетаскивания, не возвращается", async ({
    page,
  }) => {
    await openWithDesign(page, { ...small, flash: { cx: 60, cy: 60, diameter: 8 } });
    const { pxPerMm } = await screen(page);
    const start = await center(page, ".flash-hit");
    await drag(page, start, { x: start.x - 5 * pxPerMm, y: start.y + 5 * pxPerMm }, false);
    await page.keyboard.press("Delete");
    await expect(page.locator(".case-flash")).toHaveCount(0);
    // Кнопка ещё зажата: движение не должно вернуть вспышку
    await page.mouse.move(start.x - 10 * pxPerMm, start.y + 10 * pxPerMm, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator(".case-flash")).toHaveCount(0);
  });

  test("булавка посреди перетаскивания останавливает вспышку", async ({ page, isMobile }) => {
    test.skip(isMobile, "на телефоне булавка в шторке");
    await openWithDesign(page, { ...small, flash: { cx: 60, cy: 60, diameter: 8 } });
    const { pxPerMm } = await screen(page);
    const glass = page.locator(".flash-glass");
    const readCx = () => glass.evaluate((circle) => Number(circle.getAttribute("cx")));
    const start = await center(page, ".flash-hit");
    // Нажатие на вспышку раскрывает раздел выреза с булавкой
    await drag(page, start, { x: start.x - 5 * pxPerMm, y: start.y }, false);
    await page.getByRole("button", { name: "Закрепить" }).dispatchEvent("click");
    await expect(page.getByRole("button", { name: "Закреплён" })).toBeVisible();
    const pinned = await readCx();
    await page.mouse.move(start.x - 15 * pxPerMm, start.y, { steps: 4 });
    await page.mouse.up();
    expect(await readCx()).toBe(pinned);
  });

  test("вспышка перетаскивается и не заходит на рамку чехла, в том числе в углу", async ({
    page,
  }) => {
    await openWithDesign(page, { ...small, flash: { cx: 60, cy: 60, diameter: 8 } });
    const { pxPerMm } = await screen(page);
    const hit = page.locator(".flash-hit");
    const readFlash = () =>
      hit.evaluate((circle) => ({
        cx: Number(circle.getAttribute("cx")),
        cy: Number(circle.getAttribute("cy")),
      }));
    const start = await center(page, ".flash-hit");

    // Не к оси чехла: там вспышка примагничивается
    await drag(page, start, { x: start.x - 6 * pxPerMm, y: start.y + 10 * pxPerMm });
    // Выделена вспышка, а не картинка: рамка без ручек
    await expect(page.locator(".selection-box")).toHaveCount(1);
    await expect(page.locator(".handle")).toHaveCount(0);
    const moved = await readFlash();
    expect(moved.cx).toBeCloseTo(54, 0);
    expect(moved.cy).toBeCloseTo(70, 0);

    const now = await center(page, ".flash-hit");
    await drag(page, now, { x: now.x - 400, y: now.y + 2000 });
    // В угол: круг с бортиком (4 + 1.2) касается внутреннего скругления рамки (11 − 3 = 8 мм,
    // центр дуги — 11 мм от краёв), то есть его центр в 8 − 5.2 = 2.8 мм от центра дуги
    const clamped = await readFlash();
    expect(clamped.cx).toBeLessThan(11);
    expect(clamped.cy).toBeGreaterThan(phone.height - 11);
    expect(Math.hypot(clamped.cx - 11, clamped.cy - (phone.height - 11))).toBeCloseTo(2.8, 1);
  });
});

test("превью в PNG: картинка внутри чехла, вырез под камеру не закрашен, фон чехла на месте", async ({
  page,
  isMobile,
}) => {
  // Картинка закрывает верх чехла вместе с вырезом, низ чехла пустой
  await openWithDesign(page, {
    phone,
    camera,
    layers: [layer({ cx: 39, cy: 50, width: 78, height: 100 })],
  });

  const downloading = page.waitForEvent("download");
  if (isMobile)
    await page
      .getByRole("toolbar", { name: "Инструменты конструктора" })
      .getByRole("button", { name: "Скачать" })
      .click();
  else await page.getByRole("button", { name: "Скачать превью" }).click();
  const png = await readFile(await (await downloading).path());

  // Экспорт — 10 px на мм
  const mm = (x: number, y: number) => [Math.round(x * 10), Math.round(y * 10)];
  const points = {
    image: mm(39, 70),
    cameraHole: mm(camera.x + camera.width / 2, camera.y + camera.height / 2),
    empty: mm(39, 140),
  };
  const result = await page.evaluate(
    async ({ base64, points }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const pixel = ([x, y]: number[]) => [...context.getImageData(x, y, 1, 1).data];
      return {
        size: [image.width, image.height],
        image: pixel(points.image),
        cameraHole: pixel(points.cameraHole),
        empty: pixel(points.empty),
      };
    },
    { base64: png.toString("base64"), points },
  );

  expect(result.size).toEqual([780, 1634]);
  expect(result.image).toEqual([255, 0, 0, 255]);
  // Вырез: тёмный блок камеры, а не картинка
  expect(result.cameraHole[0]).toBeLessThan(100);
  // Низ чехла без картинки: светлый непрозрачный фон (.case-base), а не прозрачность
  expect(result.empty[3]).toBe(255);
  expect(Math.min(...result.empty.slice(0, 3))).toBeGreaterThan(200);
});

test("превью в PNG: вспышка вырезает картинку под собой", async ({ page, isMobile }) => {
  const flash = { cx: 60, cy: 20, diameter: 8 };
  // Картинка закрывает весь верх чехла вместе со вспышкой
  await openWithDesign(page, {
    phone,
    camera,
    flash,
    layers: [layer({ cx: 39, cy: 50, width: 78, height: 100 })],
  });

  const downloading = page.waitForEvent("download");
  if (isMobile)
    await page
      .getByRole("toolbar", { name: "Инструменты конструктора" })
      .getByRole("button", { name: "Скачать" })
      .click();
  else await page.getByRole("button", { name: "Скачать превью" }).click();
  const png = await readFile(await (await downloading).path());

  // Экспорт — 10 px на мм: центр вспышки и картинка рядом с ней
  const result = await page.evaluate(
    async ({ base64, points }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const pixel = ([x, y]: number[]) => [...context.getImageData(x, y, 1, 1).data];
      return { flash: pixel(points.flash), image: pixel(points.image) };
    },
    { base64: png.toString("base64"), points: { flash: [600, 200], image: [600, 500] } },
  );

  expect(result.image).toEqual([255, 0, 0, 255]);
  // Вспышка светлая и не красная: картинка под ней вырезана
  expect(result.flash[1]).toBeGreaterThan(200);
  expect(result.flash[3]).toBe(255);
});

test("миниатюра макета в заказе: без ручек и областей захвата, картинка на месте", async ({
  page,
}) => {
  const design = { phone, camera, layers: [layer({ cx: 30, cy: 110, width: 30, height: 20 })] };
  await page.goto("/order");
  await page.evaluate(
    (value) => localStorage.setItem("constructor-order-design", JSON.stringify(value)),
    design,
  );
  await page.reload();

  const thumb = page
    .getByRole("link", { name: "Открыть макет в конструкторе" })
    .locator("svg.case-canvas");
  await expect(thumb).toBeVisible();
  await expect(thumb.locator("image")).toHaveCount(1);
  await expect(thumb.locator(".layer-hit, .handle, .camera-hit, .case-ghost")).toHaveCount(0);
  await expect(thumb.locator(".case-outline")).toHaveCount(1);
});

test("миниатюра варианта в конструкторе: без ручек, даже когда картинка на холсте выделена", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "на телефоне варианты в шторке");
  await openWithDesign(page, {
    phone,
    camera,
    layers: [layer({ cx: 30, cy: 110, width: 30, height: 20 })],
  });
  await page.locator(".preview-stage .layer-hit").click();
  await page
    .locator(".constructor-panel")
    .getByRole("button", { name: "Сохранить вариант" })
    .click();

  const thumb = page.locator(".constructor-panel .variant svg.case-canvas");
  await expect(thumb).toHaveCount(1);
  await expect(thumb.locator("image")).toHaveCount(1);
  await expect(
    thumb.locator(".layer-hit, .handle, .camera-hit, .case-ghost, .selection-box"),
  ).toHaveCount(0);
  // Выделение на холсте при этом осталось
  await expect(page.locator(".preview-stage .handle-rotate")).toHaveCount(1);
});
