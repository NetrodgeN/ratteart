import { describe, expect, it } from "vitest";
import { INDEXABLE_PAGES } from "./indexablePages";
import { resolveSnippet, snippetKey } from "./snippets";

const PRICES = {
  title: "Цены · Роспись чехла для телефона",
  description:
    "Сколько стоит роспись чехла: уровни сложности, из чего складывается цена и что можно добавить.",
};

describe("сниппет страницы", () => {
  it("без записи в админке — тексты из кода", () => {
    expect(resolveSnippet("/prices")).toEqual(PRICES);
    expect(resolveSnippet("/prices", {})).toEqual(PRICES);
  });

  it("заполненные поля заменяют тексты из кода, без пробелов по краям", () => {
    const stored = { prices: { title: "  Прайс ", description: "Сколько стоит\n" } };

    expect(resolveSnippet("/prices", stored)).toEqual({
      title: "Прайс",
      description: "Сколько стоит",
    });
  });

  it.each([null, "", "  \n\t "])("поле %j считается пустым", (empty) => {
    expect(resolveSnippet("/prices", { prices: { title: empty, description: empty } })).toEqual(
      PRICES,
    );
  });

  it("каждое поле заменяется по отдельности", () => {
    expect(resolveSnippet("/prices", { prices: { title: "Прайс" } })).toEqual({
      title: "Прайс",
      description: PRICES.description,
    });
  });

  it("у каждой индексируемой страницы свои заголовок и описание", () => {
    const snippets = INDEXABLE_PAGES.map((path) => resolveSnippet(path));

    for (const field of ["title", "description"] as const) {
      const texts = snippets.map((snippet) => snippet[field]);
      expect(texts.every((text) => text.trim().length > 0)).toBe(true);
      expect(new Set(texts).size).toBe(INDEXABLE_PAGES.length);
    }
  });

  it("главная хранится под ключом home, остальные — по адресу без косой черты", () => {
    expect(snippetKey("/")).toBe("home");
    expect(snippetKey("/prices")).toBe("prices");
  });

  it("ни один ключ не совпадает со свойством любого объекта", () => {
    expect(INDEXABLE_PAGES.map((path) => snippetKey(path)).filter((key) => key in {})).toEqual([]);
  });
});
