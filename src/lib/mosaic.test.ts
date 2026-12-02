import { describe, expect, it } from "vitest";
import { MOSAIC_LAYOUTS, mosaicSlots, numberCells } from "./mosaic";

describe("numberCells", () => {
  it("нумерует только заполненные ячейки, пустые остаются null", () => {
    const { cells, items } = numberCells(["a", null, "b", null, null, "c"]);
    expect(items).toEqual(["a", "b", "c"]);
    expect(cells).toEqual([
      { item: "a", index: 0 },
      null,
      { item: "b", index: 1 },
      null,
      null,
      { item: "c", index: 2 },
    ]);
  });

  it("пустая мозаика — нет работ для просмотра", () => {
    expect(numberCells([null, null]).items).toEqual([]);
  });

  it("повтор работы — отдельная ячейка со своим номером", () => {
    const { cells } = numberCells(["a", "a"]);
    expect(cells.map((cell) => cell?.index)).toEqual([0, 1]);
  });
});

describe("mosaicSlots", () => {
  it("по 6 ячеек на блок, имена с единицы", () => {
    expect(mosaicSlots(["a"])).toEqual(["slot1", "slot2", "slot3", "slot4", "slot5", "slot6"]);
    expect(mosaicSlots(["a", "b"])).toHaveLength(12);
  });
});

describe("MOSAIC_LAYOUTS", () => {
  /** Ячейки сетки 7×8, которые занимает grid-area «r1 / c1 / r2 / c2» */
  const cellsOf = (area: string) => {
    const [r1, c1, r2, c2] = area.split("/").map(Number);
    const cells: string[] = [];
    for (let row = r1; row < r2; row++)
      for (let col = c1; col < c2; col++) cells.push(`${row}:${col}`);
    return cells;
  };

  it.each(Object.entries(MOSAIC_LAYOUTS))(
    "раскладка %s покрывает сетку 7×8 без наложений",
    (_, areas) => {
      const cells = areas.flatMap(cellsOf);
      expect(new Set(cells).size).toBe(cells.length);
      expect(cells).toHaveLength(7 * 8);
    },
  );
});
