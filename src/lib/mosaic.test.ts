import { describe, expect, it } from "vitest";
import { coverScale, MOSAIC_LAYOUTS, mosaicSlots, mosaicTileSizes, numberCells } from "./mosaic";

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
  it("по 5 ячеек на блок, имена с единицы", () => {
    expect(mosaicSlots(["a"])).toEqual(["slot1", "slot2", "slot3", "slot4", "slot5"]);
    expect(mosaicSlots(["a", "a"])).toHaveLength(10);
  });
});

describe("MOSAIC_LAYOUTS", () => {
  /** Ячейки сетки 3×4, которые занимает grid-area «r1 / c1 / r2 / c2» */
  const cellsOf = (area: string) => {
    const [r1, c1, r2, c2] = area.split("/").map(Number);
    const cells: string[] = [];
    for (let row = r1; row < r2; row++)
      for (let col = c1; col < c2; col++) cells.push(`${row}:${col}`);
    return cells;
  };

  it.each(Object.entries(MOSAIC_LAYOUTS))(
    "раскладка %s покрывает сетку 3×4 без наложений",
    (_, areas) => {
      const cells = areas.flatMap(cellsOf);
      expect(new Set(cells).size).toBe(cells.length);
      expect(cells).toHaveLength(3 * 4);
    },
  );
});

describe("mosaicTileSizes", () => {
  it("широкая ячейка на две колонки — 12/17 ширины мозаики", () => {
    expect(mosaicTileSizes("1 / 1 / 2 / 3")).toBe(
      "(max-width: 1168px) calc((100vw - 48px) * 0.706), 791px",
    );
  });

  it("ячейки первых двух колонок — 6/17, третьей — 5/17", () => {
    expect(mosaicTileSizes("2 / 1 / 5 / 2")).toBe(
      "(max-width: 1168px) calc((100vw - 48px) * 0.353), 396px",
    );
    expect(mosaicTileSizes("2 / 2 / 5 / 3")).toBe(
      "(max-width: 1168px) calc((100vw - 48px) * 0.353), 396px",
    );
    expect(mosaicTileSizes("1 / 3 / 3 / 4")).toBe(
      "(max-width: 1168px) calc((100vw - 48px) * 0.295), 330px",
    );
  });

  it("у каждой ячейки раскладки свой размер, не больше ширины мозаики", () => {
    for (const area of MOSAIC_LAYOUTS.a) {
      const px = Number(/(\d+)px$/.exec(mosaicTileSizes(area))?.[1]);
      expect(px).toBeGreaterThan(0);
      expect(px).toBeLessThanOrEqual(1120);
    }
  });
});

describe("coverScale", () => {
  it("фото шире рамки по пропорциям обрезано по бокам: файл нужен шире рамки", () => {
    expect(coverScale(3 / 4, 1 / 2)).toBe(1.5);
  });

  it("фото уже рамки или тех же пропорций — по ширине рамки", () => {
    expect(coverScale(3 / 4, 2)).toBe(1);
    expect(coverScale(2 / 3, 2 / 3)).toBe(1);
  });
});
