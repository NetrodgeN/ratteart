import { describe, expect, it } from "vitest";
import { moveFlash } from "./canvasGeometry";
import { type Camera, cameraPreset, type PhoneSize } from "./caseDesign";
import { clampFlash, FLASH_LIMITS, flashPreset, resizeFlash } from "./flash";

const phone: PhoneSize = { width: 78, height: 163.4, radius: 11, frame: 3 };

const camera = (overrides: Partial<Camera> = {}): Camera => ({
  shape: "square",
  x: 5,
  y: 5,
  width: 30,
  height: 30,
  radius: 8,
  ...overrides,
});

describe("flashPreset", () => {
  it("ставит вспышку справа от выреза, по его верхнему краю", () => {
    // 5 + 30 + зазор 3 + радиус 3.5
    expect(flashPreset(camera(), phone)).toEqual({ cx: 41.5, cy: 8.5, diameter: 7 });
  });

  it("вырез у правого края — вспышка слева от него", () => {
    expect(flashPreset(camera({ x: 43 }), phone)).toEqual({ cx: 36.5, cy: 8.5, diameter: 7 });
  });

  it("справа встаёт впритык к рамке, на миллиметр правее — уже слева", () => {
    // рамка 3 + радиус 3.5 + бортик 1.2 = 7.7 мм от края до центра
    expect(flashPreset(camera({ x: 33.8 }), phone).cx).toBe(70.3);
    expect(flashPreset(camera({ x: 33.9 }), phone).cx).toBeCloseTo(27.4, 5);
  });

  it("слева встаёт впритык к рамке, иначе — под вырез", () => {
    // Рамка 4 мм: от края до центра 8.7, вырез слева в 15.2 мм
    const thick = { ...phone, frame: 4 };
    expect(flashPreset(camera({ x: 15.2, width: 60 }), thick).cx).toBe(8.7);
    expect(flashPreset(camera({ x: 15.1, width: 60 }), thick)).toMatchObject({
      cx: 45.1,
      cy: 41.5,
    });
  });

  it("плато во всю ширину — вспышка под ним, по центру выреза", () => {
    const plateau = cameraPreset("plateau", phone);
    const flash = flashPreset(plateau, phone);
    expect(flash.cx).toBeCloseTo(phone.width / 2, 1);
    expect(flash.cy).toBeCloseTo(plateau.y + plateau.height + 6.5, 1);
  });

  it("вырез у нижнего края — вспышка не заходит на рамку", () => {
    const low = camera({ x: 0, y: 140, width: 78, height: 23.4 });
    const flash = flashPreset(low, phone);
    expect(flash.cy + flash.diameter / 2).toBeLessThanOrEqual(phone.height - phone.frame);
  });
});

describe("clampFlash", () => {
  it("держит диаметр в пределах", () => {
    expect(clampFlash({ cx: 20, cy: 20, diameter: 1 }, phone).diameter).toBe(FLASH_LIMITS.min);
    expect(clampFlash({ cx: 20, cy: 20, diameter: 99 }, phone).diameter).toBe(FLASH_LIMITS.max);
  });

  it("не пускает круг с бортиком на рамку чехла", () => {
    // рамка 3 + радиус 4 + бортик 1.2
    expect(clampFlash({ cx: -5, cy: 999, diameter: 8 }, phone)).toEqual({
      cx: 8.2,
      cy: phone.height - 8.2,
      diameter: 8,
    });
  });

  it("не пускает круг на рамку справа", () => {
    expect(clampFlash({ cx: 999, cy: 30, diameter: 8 }, phone).cx).toBeCloseTo(78 - 8.2, 5);
  });
});

describe("resizeFlash", () => {
  it("меняет диаметр вокруг центра", () => {
    expect(resizeFlash({ cx: 30, cy: 30, diameter: 7 }, 10, phone)).toEqual({
      cx: 30,
      cy: 30,
      diameter: 10,
    });
  });

  it("у рамки центр отодвигается, чтобы круг на неё не заходил", () => {
    expect(resizeFlash({ cx: 7.7, cy: 30, diameter: 7 }, 12, phone).cx).toBeCloseTo(10.2, 5);
  });
});

describe("moveFlash", () => {
  const flash = { cx: 20, cy: 20, diameter: 8 };

  it("сдвигает вспышку", () => {
    expect(moveFlash(flash, { x: 5, y: 7 }, phone, 1)).toEqual({
      flash: { cx: 25, cy: 27, diameter: 8 },
      guides: { x: false, y: false },
    });
  });

  it("примагничивает центр к вертикальной оси чехла", () => {
    const { flash: moved, guides } = moveFlash(flash, { x: 18.5, y: 0 }, phone, 1);
    expect(moved.cx).toBe(phone.width / 2);
    expect(guides).toEqual({ x: true, y: false });
  });

  it("не выпускает за край чехла", () => {
    expect(moveFlash(flash, { x: -100, y: -100 }, phone, 1).flash).toMatchObject({
      cx: 8.2,
      cy: 8.2,
    });
  });
});
