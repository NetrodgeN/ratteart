import { describe, expect, it } from "vitest";
import { cropStyle, MAX_CROP_ZOOM, moveCrop, NO_CROP, parseCrop, zoomCrop } from "./crop";

const square = { width: 100, height: 100 };

describe("parseCrop", () => {
  it.each([
    null,
    undefined,
    "x",
    [],
    {},
    { x: 1, y: 2 },
    { x: "1", y: 2, zoom: 1 },
    { x: 1, y: NaN, zoom: 1 },
  ])("%j — кадр по центру", (value) => expect(parseCrop(value)).toEqual(NO_CROP));

  it("читает сохранённый кадр и держит его в пределах", () => {
    expect(parseCrop({ x: 10, y: 90, zoom: 2 })).toEqual({ x: 10, y: 90, zoom: 2 });
    expect(parseCrop({ x: -5, y: 120, zoom: 0.2 })).toEqual({ x: 0, y: 100, zoom: 1 });
    expect(parseCrop({ x: 0, y: 0, zoom: 99 }).zoom).toBe(MAX_CROP_ZOOM);
  });
});

describe("moveCrop", () => {
  it("широкое фото едет за указателем: потянули вправо — виден левый край", () => {
    // Фото 200×100 в рамке 100×100: запас по ширине 100 px
    expect(moveCrop(NO_CROP, { x: 20, y: 30 }, square, 2)).toEqual({ x: 30, y: 50, zoom: 1 });
    expect(moveCrop(NO_CROP, { x: 500, y: 0 }, square, 2).x).toBe(0);
  });

  it("высокое фото двигается только по вертикали", () => {
    expect(moveCrop(NO_CROP, { x: 20, y: -20 }, square, 0.5)).toEqual({ x: 50, y: 70, zoom: 1 });
  });

  it("увеличенное фото двигается по обеим осям", () => {
    expect(moveCrop({ x: 50, y: 50, zoom: 2 }, { x: 10, y: -10 }, square, 1)).toEqual({
      x: 40,
      y: 60,
      zoom: 2,
    });
  });
});

describe("zoomCrop", () => {
  it("центр рамки остаётся на месте", () => {
    // Фото 200×100, виден левый край: в центре рамки точка 50 из 200, то есть 1/4 ширины.
    // При масштабе 2 фото 400×200, запас 300: сдвиг 100 − 50 = 50
    const crop = zoomCrop({ x: 0, y: 50, zoom: 1 }, 2, square, 2);
    expect(crop.x).toBeCloseTo((50 / 300) * 100);
    expect(crop.y).toBeCloseTo(50);
    expect(zoomCrop(crop, 1, square, 2).x).toBeCloseTo(0);
  });

  it("масштаб в пределах, а без запаса кадр возвращается в центр", () => {
    expect(zoomCrop(NO_CROP, 10, square, 1).zoom).toBe(MAX_CROP_ZOOM);
    expect(zoomCrop({ x: 0, y: 100, zoom: 2 }, 0, square, 1)).toEqual(NO_CROP);
  });
});

it("cropStyle: положение и точка масштаба совпадают", () => {
  expect(cropStyle({ x: 10, y: 20, zoom: 1.5 })).toEqual({
    objectPosition: "10% 20%",
    transformOrigin: "10% 20%",
    scale: "1.5",
  });
});
