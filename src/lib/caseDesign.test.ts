import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cameraLimits,
  cameraPreset,
  cameraShapes,
  clampCamera,
  coverLayer,
  createId,
  defaultDesign,
  flipLayer,
  frameOf,
  layerScale,
  resizeCamera,
  rotateLayerTo,
  scaleLayer,
  signedRotation,
  validateImageFile,
  type Camera,
  type CameraShape,
  type Layer,
  type PhoneSize,
} from "./caseDesign";

const phone: PhoneSize = { width: 78, height: 163.4, radius: 11, frame: 3 };

const layer = (overrides: Partial<Layer> = {}): Layer => ({
  id: "l1",
  name: "cat.png",
  src: "data:image/png;base64,",
  naturalWidth: 1000,
  naturalHeight: 500,
  cx: 10,
  cy: 20,
  width: 100,
  height: 50,
  rotation: 30,
  flipX: true,
  ...overrides,
});

const camera = (overrides: Partial<Camera> = {}): Camera => ({
  shape: "square",
  x: 10,
  y: 10,
  width: 30,
  height: 30,
  radius: 8,
  ...overrides,
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("defaultDesign", () => {
  it("конструктор открывается с пустым iPhone 78×163.4 мм и квадратным вырезом", () => {
    expect(defaultDesign()).toEqual({
      phone: { width: 78, height: 163.4, radius: 11, frame: 3 },
      camera: { shape: "square", x: 4.7, y: 4.7, width: 35.9, height: 35.9, radius: 9.3 },
      layers: [],
    });
  });

  it("картинка, добавленная в один макет, не появляется в новом", () => {
    defaultDesign().layers.push(layer());
    expect(defaultDesign().layers).toEqual([]);
  });
});

describe("frameOf", () => {
  it("рамка в пределах — как есть", () => {
    expect(frameOf({ ...phone, frame: 5 })).toBe(5);
  });

  it("рамка тоньше 3 мм становится 3 мм", () => {
    expect(frameOf({ ...phone, frame: 1 })).toBe(3);
  });

  it("у старого макета без рамки — 3 мм", () => {
    expect(frameOf({ width: 78, height: 163.4, radius: 11 } as PhoneSize)).toBe(3);
  });
});

describe("cameraPreset", () => {
  it.each<[CameraShape, Omit<Camera, "shape">]>([
    ["plateau", { x: 3, y: 3, width: 72, height: 39, radius: 8 }],
    ["square", { x: 4.7, y: 4.7, width: 35.9, height: 35.9, radius: 9.3 }],
    ["pill", { x: 6.2, y: 6.2, width: 17.2, height: 46.8, radius: 8.6 }],
    ["bar", { x: 4.7, y: 14.7, width: 68.6, height: 15.6, radius: 7.8 }],
    ["circle", { x: 22.6, y: 7.8, width: 32.8, height: 32.8, radius: 16.4 }],
  ])("%s для iPhone 78 мм", (shape, expected) => {
    expect(cameraPreset(shape, phone)).toEqual({ shape, ...expected });
  });

  it("плато прилегает к толстой рамке и повторяет её внутреннее скругление", () => {
    expect(cameraPreset("plateau", { ...phone, frame: 5 })).toMatchObject({
      x: 5,
      y: 5,
      width: 68,
      radius: 6,
    });
  });

  it("скругление плато не меньше 2 мм, даже если рамка толще скругления чехла", () => {
    expect(cameraPreset("plateau", { ...phone, radius: 4, frame: 3 }).radius).toBe(2);
  });

  it("плато у старого макета без рамки считает рамку по минимуму", () => {
    const { frame: _, ...withoutFrame } = phone;
    expect(cameraPreset("plateau", withoutFrame as PhoneSize)).toMatchObject({
      x: 3,
      y: 3,
      width: 72,
    });
  });

  it("высота полосы зависит от высоты телефона, остальные формы — только от ширины", () => {
    const taller = { ...phone, height: 200 };
    expect(cameraPreset("bar", taller).y).toBe(18);
    for (const shape of ["plateau", "square", "pill", "circle"] as const)
      expect(cameraPreset(shape, taller)).toEqual(cameraPreset(shape, phone));
  });

  it.each([40, 60, 78, 120, 250])("при ширине %i мм любой вырез внутри чехла", (width) => {
    const size = { ...phone, width, height: width * 2.1 };
    for (const { shape } of cameraShapes) {
      const cam = cameraPreset(shape, size);
      expect(cam.x, shape).toBeGreaterThanOrEqual(0);
      expect(cam.y, shape).toBeGreaterThanOrEqual(0);
      expect(cam.x + cam.width, shape).toBeLessThanOrEqual(width);
      expect(cam.radius, shape).toBeLessThanOrEqual(Math.min(cam.width, cam.height) / 2);
    }
  });
});

describe("cameraLimits", () => {
  it("ширина — между рамками с бортиком, высота — до половины высоты, минимум 5 мм", () => {
    const limits = cameraLimits(phone, "square");
    expect(limits).toMatchObject({ min: 5, maxHeight: 81.7 });
    // 78 − 2 × (рамка 3 + бортик 1.2)
    expect(limits.maxWidth).toBeCloseTo(69.6);
  });

  it("плато — во всю ширину между рамками", () => {
    expect(cameraLimits(phone, "plateau").maxWidth).toBe(72);
  });
});

describe("resizeCamera", () => {
  it("меняет размер, сохраняя центр", () => {
    expect(resizeCamera(camera(), { width: 40, height: 20 })).toEqual(
      camera({ x: 5, y: 15, width: 40, height: 20 }),
    );
  });

  it("незаданная сторона не меняется", () => {
    expect(resizeCamera(camera(), { width: 20 })).toEqual(camera({ x: 15, width: 20 }));
    expect(resizeCamera(camera(), { height: 40 })).toEqual(camera({ y: 5, height: 40 }));
  });

  it("не меняет исходный вырез", () => {
    const original = camera();
    resizeCamera(original, { width: 50 });
    expect(original).toEqual(camera());
  });
});

describe("clampCamera", () => {
  it("вырез в пределах не меняется", () => {
    expect(clampCamera(camera(), phone)).toEqual(camera());
  });

  it("размер не меньше 5 мм и не больше пределов телефона", () => {
    expect(clampCamera(camera({ width: 1, height: 2, radius: 0 }), phone)).toMatchObject({
      width: 5,
      height: 5,
    });
    expect(clampCamera(camera({ width: 200, height: 200, x: 0, y: 0 }), phone)).toMatchObject({
      width: expect.closeTo(69.6),
      height: 81.7,
    });
  });

  it("не выходит за левый и верхний край", () => {
    expect(clampCamera(camera({ x: -4, y: -7 }), phone)).toMatchObject({
      x: expect.closeTo(4.2),
      y: expect.closeTo(4.2),
    });
  });

  it("не выходит за правый и нижний край", () => {
    expect(clampCamera(camera({ x: 70, y: 160 }), phone)).toMatchObject({
      x: expect.closeTo(43.8),
      y: expect.closeTo(129.2),
    });
  });

  it("прижатый к рамке вырез остаётся у рамки", () => {
    expect(clampCamera(camera({ x: 43.8, y: 129.2 }), phone)).toMatchObject({
      x: expect.closeTo(43.8),
      y: expect.closeTo(129.2),
    });
  });

  it("скругление от 0 до половины меньшей стороны", () => {
    expect(clampCamera(camera({ radius: -3 }), phone).radius).toBe(0);
    expect(clampCamera(camera({ width: 30, height: 10, radius: 20 }), phone).radius).toBe(5);
    expect(clampCamera(camera({ width: 10, height: 30, radius: 20 }), phone).radius).toBe(5);
  });

  it("крошечный вырез, растянутый до 5 мм, скруглён не больше чем наполовину", () => {
    expect(clampCamera(camera({ width: 2, height: 2, radius: 4 }), phone).radius).toBe(2.5);
  });

  it("не заходит на рамку: до края остаются рамка и бортик выреза", () => {
    // рамка 3 + бортик 1.2
    const topLeft = clampCamera(camera({ x: -50, y: -50 }), phone);
    expect(topLeft.x).toBeCloseTo(4.2);
    expect(topLeft.y).toBeCloseTo(4.2);
    const bottomRight = clampCamera(camera({ x: 500, y: 500 }), phone);
    expect(bottomRight.x + 30).toBeCloseTo(78 - 4.2);
    expect(bottomRight.y + 30).toBeCloseTo(163.4 - 4.2);
  });

  it.each([
    [-50, -50],
    [500, -50],
    [-50, 500],
    [500, 500],
  ])("острый угол не выходит за скругление рамки (%i, %i)", (x, y) => {
    const cam = clampCamera(camera({ x, y, radius: 0 }), phone);
    // Центр дуги рамки в 11 мм от краёв, её радиус за вычетом бортика 11 − 3 − 1.2 = 6.8
    const fromLeft = x < 0 ? cam.x : 78 - cam.x - 30;
    const fromTop = y < 0 ? cam.y : 163.4 - cam.y - 30;
    expect(fromLeft).toBeCloseTo(11 - 6.8 / Math.SQRT2);
    expect(fromTop).toBeCloseTo(11 - 6.8 / Math.SQRT2);
  });

  it("у прямой стороны острые углы не мешают прижать вырез к рамке", () => {
    const cam = clampCamera(camera({ x: -50, y: 60, radius: 0 }), phone);
    expect(cam.x).toBeCloseTo(4.2);
    expect(cam.y).toBe(60);
  });

  it("широкий вырез с острыми углами остаётся по центру и опускается ниже скругления", () => {
    const cam = clampCamera(camera({ x: 0, y: 0, width: 78, radius: 0 }), phone);
    expect(cam.width).toBeCloseTo(69.6);
    expect(cam.x).toBeCloseTo(4.2);
    expect(cam.y).toBeCloseTo(11);
  });

  it.each(cameraShapes)("$label: новый вырез уже внутри рамки", ({ shape }) => {
    const preset = cameraPreset(shape, phone);
    expect(clampCamera(preset, phone)).toEqual(preset);
  });

  it("форма выреза сохраняется", () => {
    expect(clampCamera(camera({ shape: "pill", x: -1 }), phone).shape).toBe("pill");
  });
});

describe("coverLayer", () => {
  it("широкая картинка заполняет чехол по высоте, по центру, без поворота и отражения", () => {
    const covered = coverLayer(layer(), phone);
    expect(covered.height).toBeCloseTo(163.4);
    expect(covered.width).toBeCloseTo(326.8);
    expect(covered).toMatchObject({ cx: 39, cy: 81.7, rotation: 0, flipX: false });
  });

  it("высокая картинка заполняет чехол по ширине", () => {
    const covered = coverLayer(layer({ naturalWidth: 500, naturalHeight: 2000 }), phone);
    expect(covered.width).toBeCloseTo(78);
    expect(covered.height).toBeCloseTo(312);
  });

  it("остальные поля слоя не трогает", () => {
    expect(coverLayer(layer(), phone)).toMatchObject({
      id: "l1",
      name: "cat.png",
      naturalWidth: 1000,
      naturalHeight: 500,
    });
  });
});

describe("масштаб и поворот", () => {
  it("flipLayer переключает отражение туда и обратно", () => {
    expect(flipLayer(layer({ flipX: false })).flipX).toBe(true);
    expect(flipLayer(layer({ flipX: true })).flipX).toBe(false);
  });

  it("после coverLayer масштаб 100%", () => {
    expect(layerScale(coverLayer(layer(), phone), phone)).toBeCloseTo(100);
  });

  it("scaleLayer задаёт процент от размера «на весь чехол»", () => {
    const scaled = scaleLayer(coverLayer(layer(), phone), 50, phone);
    expect(scaled.width).toBeCloseTo(163.4);
    expect(scaled.height).toBeCloseTo(81.7);
    expect(layerScale(scaled, phone)).toBeCloseTo(50);
  });

  it("scaleLayer сохраняет пропорции, изменённые Shift-ресайзом, и центр", () => {
    const stretched = layer({ width: 200, height: 200, cx: 30, cy: 40 });
    const scaled = scaleLayer(stretched, 100, phone);
    expect(scaled.width).toBeCloseTo(326.8);
    expect(scaled.height).toBeCloseTo(326.8);
    expect(scaled).toMatchObject({ cx: 30, cy: 40 });
  });

  it.each([
    [0, 0],
    [90, 90],
    [180, 180],
    [181, -179],
    [270, -90],
    [359, -1],
  ])("signedRotation(%i) = %i", (stored, signed) => {
    expect(signedRotation(stored)).toBe(signed);
  });

  it.each([
    [0, 0],
    [45, 45],
    [360, 0],
    [370, 10],
    [-90, 270],
    [-450, 270],
  ])("rotateLayerTo(%i) хранит %i", (deg, stored) => {
    expect(rotateLayerTo(layer(), deg).rotation).toBe(stored);
  });
});

describe("validateImageFile", () => {
  const file = (type: string, size = 100) => new File([new Uint8Array(size)], "pic", { type });

  it.each(["image/png", "image/jpeg", "image/webp"])("%s подходит", (type) => {
    expect(validateImageFile(file(type))).toBeNull();
  });

  it.each(["image/gif", "image/svg+xml", "application/pdf", ""])("%j не подходит", (type) => {
    expect(validateImageFile(file(type))).toBe("Подойдут только JPG, PNG или WEBP");
  });

  const MB = 1024 * 1024;

  it("ровно 10 МБ — можно", () => {
    expect(validateImageFile(file("image/png", 10 * MB))).toBeNull();
  });

  it("больше 10 МБ — нельзя", () => {
    expect(validateImageFile(file("image/png", 10 * MB + 1))).toBe("Файл больше 10 МБ");
  });

  it("у большого файла неподходящего типа — ошибка про тип", () => {
    expect(validateImageFile(file("image/gif", 10 * MB + 1))).toBe(
      "Подойдут только JPG, PNG или WEBP",
    );
  });
});

describe("createId", () => {
  const fiftyIds = () => new Set(Array.from({ length: 50 }, createId));

  it("id не повторяются", () => {
    expect(fiftyIds().size).toBe(50);
  });

  it("id не повторяются и без crypto.randomUUID (дев-сервер открыт с телефона по http)", () => {
    vi.stubGlobal("crypto", {});
    expect(fiftyIds().size).toBe(50);
  });
});

describe("сохранение в браузере", () => {
  /* localStorage в Node нет — подменяем его хранилищем в памяти: это граница с браузером,
     а не внутренняя деталь. Проверяем только через API модуля, «перезагрузка» — свежий импорт */

  /** full — хранилище переполнено, setItem бросает QuotaExceededError */
  const useStorage = ({ full = false, saved = {} as Record<string, string> } = {}) => {
    const data = new Map(Object.entries(saved));
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, next: string) => {
        if (full) throw new DOMException("full", "QuotaExceededError");
        data.set(key, next);
      },
      removeItem: (key: string) => data.delete(key),
    });
  };

  /** Новая загрузка страницы: модуль заново читает localStorage */
  const openPage = async () => {
    vi.resetModules();
    return import("./caseDesign");
  };

  const variants = (count: number) =>
    Array.from({ length: count }, (_, i) => ({ id: `v${i}`, design: defaultDesign() }));

  it("сохранённые варианты на месте после перезагрузки", async () => {
    useStorage();
    (await openPage()).saveVariants(variants(2));
    expect((await openPage()).variantsStore.get()).toEqual(variants(2));
  });

  it("после перезагрузки открываются не больше 4 вариантов", async () => {
    useStorage();
    (await openPage()).saveVariants(variants(6));
    expect((await openPage()).variantsStore.get().map((v) => v.id)).toEqual([
      "v0",
      "v1",
      "v2",
      "v3",
    ]);
  });

  it("испорченные данные в хранилище — пустой список вариантов", async () => {
    useStorage({ saved: { "constructor-variants": '{"not":"an array"}' } });
    expect((await openPage()).variantsStore.get()).toEqual([]);
  });

  it("варианты, не поместившиеся в хранилище, видны до перезагрузки, потом пропадают", async () => {
    useStorage({ full: true });
    const page = await openPage();
    expect(page.saveVariants(variants(1))).toBe(false);
    expect(page.variantsStore.get()).toEqual(variants(1));
    expect((await openPage()).variantsStore.get()).toEqual([]);
  });

  it("макет, отправленный в заказ, на месте после перезагрузки", async () => {
    useStorage();
    expect((await openPage()).saveOrderDesign(defaultDesign())).toBe(true);
    expect((await openPage()).orderDesignStore.get()).toEqual(defaultDesign());
  });

  it("очищенный макет заказа не возвращается после перезагрузки", async () => {
    useStorage();
    const page = await openPage();
    page.saveOrderDesign(defaultDesign());
    page.clearOrderDesign();
    expect(page.orderDesignStore.get()).toBeNull();
    expect((await openPage()).orderDesignStore.get()).toBeNull();
  });

  it("макет, не поместившийся в хранилище, в заказ не попадает", async () => {
    useStorage({ full: true });
    const page = await openPage();
    expect(page.saveOrderDesign(defaultDesign())).toBe(false);
    expect(page.orderDesignStore.get()).toBeNull();
  });

  it("макеты и варианты, сохранённые до обновления сайта, читаются", async () => {
    // Ключи localStorage — контракт с уже сохранёнными данными посетителей: переименуешь — их работа пропадёт
    useStorage({
      saved: {
        "constructor-variants": JSON.stringify(variants(1)),
        "constructor-order-design": JSON.stringify(defaultDesign()),
      },
    });
    const page = await openPage();
    expect(page.variantsStore.get()).toEqual(variants(1));
    expect(page.orderDesignStore.get()).toEqual(defaultDesign());
  });
});
