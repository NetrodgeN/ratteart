import { describe, expect, it } from "vitest";
import { formatPrice, isRealPrice, lowestPrice, sketchNote } from "./formatPrice";

describe("formatPrice", () => {
  it("разбивает разряды и ставит знак рубля", () => {
    expect(formatPrice(3000).replace(/\s/g, " ")).toBe("3 000 ₽");
  });
});

describe("lowestPrice", () => {
  it("берёт самую низкую цену", () => {
    expect(lowestPrice([5000, 3000, 8000])).toBe(3000);
  });

  it("пропускает нули, пустые и отрицательные значения", () => {
    expect(lowestPrice([0, null, undefined, -100, 4500])).toBe(4500);
  });

  it("пропускает NaN и бесконечность", () => {
    expect(lowestPrice([Number.NaN, Number.POSITIVE_INFINITY, 2500])).toBe(2500);
  });

  it("возвращает null, когда настоящих цен нет", () => {
    expect(lowestPrice([0, 0, null])).toBeNull();
    expect(lowestPrice([])).toBeNull();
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

  it("складывает роспись и эскиз", () => {
    expect(plain(sketchNote(6000, 2000))).toBe("с эскизом — 8 000 ₽");
  });

  it("без цены росписи показывает только эскиз", () => {
    expect(plain(sketchNote(0, 2000))).toBe("эскиз — 2 000 ₽");
  });

  it("без цены эскиза — по договорённости", () => {
    expect(sketchNote(6000, 0)).toBe("эскиз по договорённости");
    expect(sketchNote(0, 0)).toBe("эскиз по договорённости");
  });
});
