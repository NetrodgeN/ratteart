import { describe, expect, it } from "vitest";
import { formatPrice, isRealPrice, sketchNote } from "./formatPrice";

describe("formatPrice", () => {
  it("разбивает разряды и ставит знак рубля", () => {
    expect(formatPrice(3000).replace(/\s/g, " ")).toBe("3 000 ₽");
  });
});

describe("isRealPrice", () => {
  it("цена больше нуля — настоящая", () => {
    expect(isRealPrice(1)).toBe(true);
  });

  it("0, пусто, минус и NaN — нет", () => {
    for (const value of [0, null, undefined, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(isRealPrice(value)).toBe(false);
    }
  });
});

describe("sketchNote", () => {
  const plain = (text: string) => text.replace(/\s/g, " ");

  it("показывает надбавку за эскиз", () => {
    expect(plain(sketchNote(2000))).toBe("эскиз + 2 000 ₽");
  });

  it("без цены эскиза — по договорённости", () => {
    expect(sketchNote(0)).toBe("эскиз по договорённости");
  });
});
