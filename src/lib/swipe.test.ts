import { describe, expect, it } from "vitest";
import { SWIPE_MIN_DISTANCE, swipeStep } from "./swipe";

describe("swipeStep", () => {
  it("свайп влево — к следующему", () => {
    expect(swipeStep(-80, 0)).toBe(1);
  });

  it("свайп вправо — к предыдущему", () => {
    expect(swipeStep(80, 0)).toBe(-1);
  });

  it("короткий сдвиг — не свайп, порог включительно", () => {
    expect(swipeStep(-(SWIPE_MIN_DISTANCE - 1), 0)).toBe(0);
    expect(swipeStep(SWIPE_MIN_DISTANCE - 1, 0)).toBe(0);
    expect(swipeStep(-SWIPE_MIN_DISTANCE, 0)).toBe(1);
  });

  it("вертикальная прокрутка с уводом в сторону — не свайп", () => {
    expect(swipeStep(-80, 60)).toBe(0);
    expect(swipeStep(80, -60)).toBe(0);
  });

  it("горизонталь ровно в полтора раза больше вертикали — свайп", () => {
    expect(swipeStep(-90, 60)).toBe(1);
    expect(swipeStep(-89, 60)).toBe(0);
  });
});
