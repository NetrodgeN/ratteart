import {expect, test} from "@playwright/test";

test("приветствие при первом заходе: не закрывается мимо окна, второй раз не показывается", async ({page}) => {
    await page.goto("/constructor");
    const welcome = page.getByRole("dialog", {name: "Создадим твой чехол?"});
    await expect(welcome).toBeVisible();

    // Клик по затемнению и Esc окно не закрывают
    await page.mouse.click(5, 5);
    await page.keyboard.press("Escape");
    await expect(welcome).toBeVisible();

    await welcome.getByRole("button", {name: "Начать без изображения"}).click();
    await expect(welcome).toBeHidden();

    await page.reload();
    await expect(page.locator(".constructor")).toBeVisible();
    await expect(welcome).toBeHidden();
});

test("приветствие: «Загрузить изображение» кладёт картинку на чехол", async ({page}) => {
    await page.goto("/constructor");
    const welcome = page.getByRole("dialog", {name: "Создадим твой чехол?"});

    const chooser = page.waitForEvent("filechooser");
    await welcome.getByRole("button", {name: "Загрузить изображение"}).click();
    await (await chooser).setFiles("public/portfolio/work-01.jpg");

    await expect(welcome).toBeHidden();
    await expect(page.locator(".preview-empty")).toBeHidden();
});

test("щипок двумя пальцами масштабирует и вращает картинку одним шагом отмены", async ({page, isMobile}) => {
    test.skip(!isMobile, "жест для сенсорного экрана");
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    await page.locator(".constructor-controls input[type=file]").setInputFiles("public/portfolio/work-01.jpg");
    const hit = page.locator(".layer-hit");
    await expect(hit).toHaveCount(1);

    const readLayer = () => hit.evaluate((rect) => ({
        width: Number(rect.getAttribute("width")),
        rotation: Number(rect.getAttribute("transform")!.match(/rotate\(([-\d.]+)/)![1]),
    }));
    const before = await readLayer();

    // Настоящий мультитач через CDP: два пальца расходятся с 80 до 120 px и поворачиваются на 30°
    const box = (await page.locator(".case-canvas").boundingBox())!;
    const center = {x: box.x + box.width / 2, y: box.y + box.height / 2};
    const fingers = (radius: number, deg: number) => {
        const dx = radius * Math.cos(deg * Math.PI / 180);
        const dy = radius * Math.sin(deg * Math.PI / 180);
        return [
            {x: center.x - dx, y: center.y - dy, id: 0},
            {x: center.x + dx, y: center.y + dy, id: 1},
        ];
    };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {type: "touchStart", touchPoints: fingers(40, 0)});
    for (let step = 1; step <= 10; step++) {
        await cdp.send("Input.dispatchTouchEvent", {type: "touchMove", touchPoints: fingers(40 + step * 2, step * 3)});
    }
    await cdp.send("Input.dispatchTouchEvent", {type: "touchEnd", touchPoints: []});

    const after = await readLayer();
    expect(after.width / before.width).toBeCloseTo(1.5, 1);
    expect(after.rotation).toBeCloseTo(30, 0);
    // Страница при этом не масштабировалась
    expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1);

    await page.getByRole("button", {name: "Отменить (Ctrl+Z)"}).click();
    expect(await readLayer()).toEqual(before);
});

test("«Скачать превью» недоступна, пока на чехле нет картинок", async ({page, isMobile}) => {
    test.skip(isMobile, "на телефоне кнопки нет");
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    const download = page.getByRole("button", {name: "Скачать превью"});
    await expect(download).toBeDisabled();
    await page.locator(".constructor-controls input[type=file]").setInputFiles("public/portfolio/work-01.jpg");
    await expect(download).toBeEnabled();
});

test("вырез под камеру откреплён по умолчанию, закрепляется булавкой", async ({page, isMobile}) => {
    test.skip(isMobile, "на телефоне настройки выреза в шторке");
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    const controls = page.locator(".constructor-controls");
    const pin = controls.getByRole("button", {name: "Закрепить"});
    await expect(pin).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".camera-hit")).toHaveCount(1);
    await expect(controls.getByRole("radio").first()).toBeEnabled();
    await expect(controls.locator("input[type=range]").first()).toBeEnabled();

    await pin.click();
    await expect(controls.getByRole("button", {name: "Закреплён"})).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".camera-hit")).toHaveCount(0);
    await expect(controls.getByRole("radio").first()).toBeDisabled();
    await expect(controls.locator("input[type=range]").first()).toBeDisabled();
});

test("на чехол можно положить только одну картинку", async ({page}) => {
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    const input = page.locator(".constructor-controls input[type=file]");
    await input.setInputFiles("public/portfolio/work-01.jpg");
    await expect(page.locator(".layer-hit")).toHaveCount(1);
    await input.setInputFiles("public/portfolio/work-01.jpg");
    await expect(page.locator(".constructor-message")).toContainText("только одну картинку");
    await expect(page.locator(".layer-hit")).toHaveCount(1);
});

test("варианты: сохранённый остаётся после перезагрузки и открывается, удалённый не возвращается", async ({page, isMobile}) => {
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    // На десктопе варианты в карточке справа, на телефоне — в шторке из нижнего меню
    const panel = isMobile ? page.locator(".variants-sheet") : page.locator(".constructor-aside");
    const openPanel = async () => {
        if (isMobile) await page.getByRole("toolbar", {name: "Инструменты конструктора"}).getByRole("button", {name: "Варианты"}).click();
    };
    const save = panel.getByRole("button", {name: "Сохранить вариант"});
    const variants = panel.locator(".variant");

    await page.locator(".constructor-controls input[type=file]").setInputFiles("public/portfolio/work-01.jpg");
    await expect(page.locator(".layer-hit")).toHaveCount(1);
    // На телефоне после загрузки картинка выбрана и в нижнем меню её инструменты — возвращаем общие
    if (isMobile) await page.getByRole("toolbar", {name: "Инструменты конструктора"}).getByRole("button", {name: "Готово"}).click();
    await openPanel();
    await save.click();
    await expect(variants).toHaveCount(1);

    await page.reload();
    await expect(page.locator(".layer-hit")).toHaveCount(0);
    await openPanel();
    await expect(variants).toHaveCount(1);
    await panel.getByRole("button", {name: "Открыть вариант 1"}).click();
    await expect(page.locator(".layer-hit")).toHaveCount(1);

    await panel.getByRole("button", {name: "Удалить вариант 1"}).click();
    await expect(variants).toHaveCount(0);
    await page.reload();
    await openPanel();
    await expect(save).toBeVisible();
    await expect(variants).toHaveCount(0);
});

test("зеркало — кнопкой над превью", async ({page, isMobile}) => {
    test.skip(isMobile, "на телефоне зеркало в нижнем меню");
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    await page.locator(".constructor-controls input[type=file]").setInputFiles("public/portfolio/work-01.jpg");
    const flip = page.locator(".preview-actions").getByRole("button", {name: "Зеркало"});
    await expect(flip).toBeEnabled();
    await flip.click();
    await expect(page.locator(".case-canvas image[transform='scale(-1 1)']").first()).toBeAttached();
});

test("масштаб и поворот выбранной картинки ползунками, поворот сбрасывается в 0°", async ({page, isMobile}) => {
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    const tools = isMobile ? page.getByRole("toolbar", {name: "Инструменты конструктора"}) : page.locator(".preview-bar");
    const scaleButton = tools.getByRole("button", {name: "Масштаб"});
    // На телефоне кнопка появляется в нижнем меню только при выбранной картинке
    if (isMobile) await expect(scaleButton).toHaveCount(0);
    else await expect(scaleButton).toBeDisabled();

    await page.locator(".constructor-controls input[type=file]").setInputFiles("public/portfolio/work-01.jpg");
    const hit = page.locator(".layer-hit");
    await expect(hit).toHaveCount(1);
    const width = async () => Number(await hit.getAttribute("width"));
    const before = await width();

    await scaleButton.click();
    const scale = page.getByRole("slider", {name: "Масштаб"});
    await scale.fill("50");
    expect(await width()).toBeCloseTo(before / 2, 1);

    await tools.getByRole("button", {name: "Поворот"}).click();
    const rotate = page.getByRole("slider", {name: "Поворот"});
    await rotate.fill("-90");
    await expect(hit).toHaveAttribute("transform", /rotate\(270\)/);
    await page.getByRole("button", {name: "Сбросить"}).click();
    await expect(hit).toHaveAttribute("transform", /rotate\(0\)/);
    await expect(rotate).toHaveValue("0");
});

test("нижнее меню на телефоне: при выбранной картинке — её инструменты, «Готово» возвращает общие", async ({page, isMobile}) => {
    test.skip(!isMobile, "нижнее меню только на телефоне");
    await page.addInitScript(() => localStorage.setItem("constructor-welcome-seen", "1"));
    await page.goto("/constructor");
    const toolbar = page.getByRole("toolbar", {name: "Инструменты конструктора"});
    const labels = () => toolbar.getByRole("button").allInnerTexts();
    await expect(toolbar.getByRole("button", {name: "Скачать"})).toBeDisabled();
    expect(await labels()).toEqual(["Вырез", "Фото", "Варианты", "Скачать", "Заказать"]);

    await page.locator(".constructor-controls input[type=file]").setInputFiles("public/portfolio/work-01.jpg");
    await expect(toolbar.getByRole("button", {name: "Готово"})).toBeVisible();
    expect(await labels()).toEqual(["Масштаб", "Поворот", "Зеркало", "Удалить", "Готово"]);
    // Над холстом на телефоне — только «Отменить» и «Повторить»
    await expect(page.locator(".preview-bar").getByRole("button", {name: "Зеркало"})).toBeHidden();

    await toolbar.getByRole("button", {name: "Готово"}).click();
    await expect(toolbar.getByRole("button", {name: "Скачать"})).toBeEnabled();
});
