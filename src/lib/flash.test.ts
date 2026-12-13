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

  it("справа, пока там помещается; у угла, где рамка сдвинула бы её на вырез, — слева", () => {
    // 30 + 30 + зазор 3 + радиус 3.5
    expect(flashPreset(camera({ x: 30 }), phone)).toEqual({ cx: 66.5, cy: 8.5, diameter: 7 });
    // Справа угол рамки сдвинул бы круг вплотную к вырезу
    expect(flashPreset(camera({ x: 33.8 }), phone)).toEqual({ cx: 27.3, cy: 8.5, diameter: 7 });
  });

  it("плато у нижнего края — вспышка над ним, а не внутри выреза", () => {
    const plateau = { ...cameraPreset("plateau", phone), y: 124.4 };
    // 124.4 − зазор 3 − радиус 3.5
    expect(flashPreset(plateau, phone)).toEqual({ cx: 39, cy: 117.9, diameter: 7 });
  });

  it("места нет нигде — вспышка под вырезом, прижата к рамке", () => {
    const whole = camera({ x: 0, y: 0, width: 78, height: 163.4 });
    // Низ: 163.4 − рамка 3 − радиус 3.5 − бортик 1.2
    const flash = flashPreset(whole, phone);
    expect(flash.cx).toBe(39);
    expect(flash.cy).toBeCloseTo(155.7, 5);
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

  it("в углу держит круг с бортиком внутри скругления рамки", () => {
    // Внутреннее скругление рамки: 11 − 3 = 8 мм, центр дуги (11, 152.4). Круг с бортиком 4 + 1.2
    // касается дуги, когда его центр в 8 − 5.2 = 2.8 мм от центра дуги — по диагонали угла
    const flash = clampFlash({ cx: 0, cy: phone.height, diameter: 8 }, phone);
    expect(flash.cx).toBeCloseTo(11 - 2.8 / Math.SQRT2, 5);
    expect(flash.cy).toBeCloseTo(152.4 + 2.8 / Math.SQRT2, 5);
  });

  it("мелкая вспышка в углу тоже не заходит на рамку", () => {
    // Диаметр 4: центр не дальше 8 − (2 + 1.2) = 4.8 мм от центра дуги
    const flash = clampFlash({ cx: 6.2, cy: 157.2, diameter: 4 }, phone);
    expect(Math.hypot(flash.cx - 11, flash.cy - 152.4)).toBeCloseTo(4.8, 5);
  });

  it("скругление рамки меньше круга — угол допустимой области острый", () => {
    const sharp = { ...phone, radius: 3 };
    // рамка 3 + радиус 4 + бортик 1.2
    expect(clampFlash({ cx: -5, cy: -5, diameter: 8 }, sharp)).toEqual({
      cx: 8.2,
      cy: 8.2,
      diameter: 8,
    });
  });

  it("на прямой стороне круг упирается в рамку", () => {
    expect(clampFlash({ cx: -5, cy: 80, diameter: 8 }, phone)).toEqual({
      cx: 8.2,
      cy: 80,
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
    // По диагонали в угол: 2.8 мм от центра дуги скругления (11, 11)
    const { flash: moved } = moveFlash(flash, { x: -100, y: -100 }, phone, 1);
    expect(moved.cx).toBeCloseTo(11 - 2.8 / Math.SQRT2, 5);
    expect(moved.cy).toBeCloseTo(11 - 2.8 / Math.SQRT2, 5);
  });
});
