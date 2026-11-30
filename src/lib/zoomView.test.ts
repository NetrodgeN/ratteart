import { describe, expect, it } from "vitest";
import { clampView, followGrip, gripOf, MAX_SCALE, NO_ZOOM, zoomAt } from "./zoomView";

const size = { width: 200, height: 100 };

describe("clampView", () => {
  it("не даёт отдалить меньше исходного размера и приблизить сильнее предела", () => {
    expect(clampView({ scale: 0.5, x: 0, y: 0 }, size).scale).toBe(1);
    expect(clampView({ scale: 10, x: 0, y: 0 }, size).scale).toBe(MAX_SCALE);
  });

  it("без приближения сдвига нет", () => {
    expect(clampView({ scale: 1, x: -30, y: 40 }, size)).toEqual(NO_ZOOM);
  });

  it("край картинки не отходит от края рамки", () => {
    // При масштабе 2 картинка 400×200: сдвиг не больше половины лишнего — 100 и 50
    expect(clampView({ scale: 2, x: 500, y: -500 }, size)).toEqual({ scale: 2, x: 100, y: -50 });
    expect(clampView({ scale: 2, x: 30, y: -20 }, size)).toEqual({ scale: 2, x: 30, y: -20 });
  });
});

describe("zoomAt", () => {
  it("точка под курсором остаётся на месте", () => {
    const view = zoomAt(NO_ZOOM, { x: 50, y: 20 }, 2, size);
    expect(view).toEqual({ scale: 2, x: -50, y: -20 });
  });

  it("приближение в центр не сдвигает картинку", () => {
    expect(zoomAt(NO_ZOOM, { x: 0, y: 0 }, 3, size)).toEqual({ scale: 3, x: 0, y: 0 });
  });

  it("отдаление до исходного размера возвращает картинку на место", () => {
    const zoomed = { scale: 2, x: 80, y: -30 };
    expect(zoomAt(zoomed, { x: 10, y: 10 }, 1, size)).toEqual(NO_ZOOM);
  });

  it("масштаб сверх предела упирается в предел, точка под курсором на месте", () => {
    const view = zoomAt(NO_ZOOM, { x: 10, y: 0 }, 9, size);
    expect(view).toEqual({ scale: MAX_SCALE, x: -30, y: 0 });
  });
});

describe("followGrip", () => {
  it("один палец тянет приближенную картинку за собой, в ту же сторону", () => {
    const start = { scale: 2, x: 0, y: 0 };
    const from = gripOf([{ x: 0, y: 0 }]);
    const to = gripOf([{ x: 30, y: -10 }]);
    expect(followGrip(start, from, to, size)).toEqual({ scale: 2, x: 30, y: -10 });
  });

  it("разведённые вдвое пальцы приближают вдвое вокруг точки между ними", () => {
    const from = gripOf([
      { x: 10, y: 0 },
      { x: 30, y: 0 },
    ]);
    const to = gripOf([
      { x: 0, y: 0 },
      { x: 40, y: 0 },
    ]);
    // Точка между пальцами (20, 0) остаётся под ними
    expect(followGrip(NO_ZOOM, from, to, size)).toEqual({ scale: 2, x: -20, y: 0 });
  });

  it("сведённые пальцы отдаляют", () => {
    const start = { scale: 3, x: 0, y: 0 };
    const from = gripOf([
      { x: -30, y: 0 },
      { x: 30, y: 0 },
    ]);
    const to = gripOf([
      { x: -10, y: 0 },
      { x: 10, y: 0 },
    ]);
    expect(followGrip(start, from, to, size).scale).toBe(1);
  });
});

describe("gripOf", () => {
  it("для одного пальца — сама точка", () => {
    expect(gripOf([{ x: 5, y: 7 }])).toEqual({ center: { x: 5, y: 7 }, span: 1 });
  });

  it("для двух — середина и расстояние", () => {
    expect(
      gripOf([
        { x: 0, y: 0 },
        { x: 6, y: 8 },
      ]),
    ).toEqual({ center: { x: 3, y: 4 }, span: 10 });
  });

  it("пальцы в одной точке не дают деления на ноль", () => {
    expect(
      gripOf([
        { x: 1, y: 1 },
        { x: 1, y: 1 },
      ]).span,
    ).toBe(1);
  });
});
