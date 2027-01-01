import { describe, expect, it } from "vitest";
import { NO_CROP } from "./crop";
import {
  BLOCK_LAYOUT_IDS,
  blockGrid,
  MAX_TILES,
  numberBlocks,
  refitSlots,
  toLayout,
  upgradePage,
  usedWorks,
} from "./mosaicBlocks";

describe("blockGrid", () => {
  const variants = BLOCK_LAYOUT_IDS.flatMap((id) => [
    [id, false],
    [id, true],
  ]) as [(typeof BLOCK_LAYOUT_IDS)[number], boolean][];

  it.each(variants)("%s (отражён: %s) — сетка заполнена без наложений", (id, mirrored) => {
    const { columns, tiles } = blockGrid(id, mirrored);
    const taken = tiles.flatMap(({ area }) => {
      const [r1, c1, r2, c2] = area.split("/").map(Number);
      const cells: string[] = [];
      for (let row = r1; row < r2; row++)
        for (let column = c1; column < c2; column++) {
          expect(column).toBeGreaterThanOrEqual(1);
          expect(column).toBeLessThanOrEqual(columns.length);
          cells.push(`${row}:${column}`);
        }
      return cells;
    });
    const rows = Math.max(...taken.map((cell) => Number(cell.split(":")[0])));
    expect(new Set(taken).size).toBe(taken.length);
    expect(taken).toHaveLength(rows * columns.length);
    expect(tiles.length).toBeLessThanOrEqual(MAX_TILES);
  });

  it("отражение переставляет колонки вместе с ячейками", () => {
    const grid = blockGrid("landscape-portrait", true);
    expect(grid.columns).toEqual([1, 2]);
    expect(grid.tiles.map((tile) => tile.area)).toEqual(["1 / 2 / 2 / 3", "1 / 1 / 2 / 2"]);
    expect(grid.tiles[0].ratio).toBeCloseTo(4 / 3);
  });

  it("симметричная раскладка не отражается", () => {
    expect(blockGrid("squares", true)).toEqual(blockGrid("squares"));
  });
});

it("toLayout: неизвестная раскладка — «Мозаика»", () => {
  expect(toLayout("wide")).toBe("wide");
  expect(toLayout("нет такой")).toBe("mosaic");
  expect(toLayout(undefined)).toBe("mosaic");
});

it("numberBlocks: номера сквозные, у каждого блока свои ячейки", () => {
  const tile = (work: string) => ({ work, crop: NO_CROP });
  const { blocks, items } = numberBlocks([
    { layout: "landscapes", mirrored: false, tiles: [tile("a"), null] },
    { layout: "wide", mirrored: true, tiles: [tile("b")] },
  ]);
  expect(items).toEqual(["a", "b"]);
  expect(blocks).toEqual([
    { layout: "landscapes", mirrored: false, cells: [{ item: tile("a"), index: 0 }, null] },
    { layout: "wide", mirrored: true, cells: [{ item: tile("b"), index: 1 }] },
  ]);
});

describe("refitSlots", () => {
  it("работы переходят по порядку без пропусков", () => {
    expect(refitSlots([null, 7, null, 8, null], "squares")).toEqual({
      slots: [7, 8, null, null, null],
      dropped: [],
    });
  });

  it("не поместившиеся работы возвращаются отдельно", () => {
    expect(refitSlots([1, 2, 3, 4, 5], "landscapes")).toEqual({
      slots: [1, 2, null, null, null],
      dropped: [3, 4, 5],
    });
  });
});

describe("usedWorks", () => {
  it("собирает работы со всех страниц, повтор считает дважды", () => {
    expect(
      usedWorks({
        "pages.0.blocks.0.tiles.slot1": { value: 7 },
        "pages.0.blocks.1.tiles.slot2": { value: 7 },
        "pages.1.blocks.0.tiles.slot1": { value: 9 },
        "pages.1.blocks.0.tiles.slot2": { value: null },
        "pages.0.works.slot1": { value: 5 },
        "pages.0.blocks.0.tiles.crop1": { value: 3 },
      }),
    ).toEqual({ 7: [1, 1], 9: [2] });
  });

  it("не считает ячейки сверх раскладки", () => {
    expect(
      usedWorks({
        "pages.0.blocks.0.tiles.layout": { value: "wide" },
        "pages.0.blocks.0.tiles.slot1": { value: 1 },
        "pages.0.blocks.0.tiles.slot2": { value: 2 },
      }),
    ).toEqual({ 1: [1] });
  });
});

describe("upgradePage", () => {
  it("10 ячеек прошлой версии становятся двумя «Мозаиками»", () => {
    const works = { slot1: 1, slot5: 5, slot6: 6, slot10: 10 };
    const empty = { slot2: null, slot3: null, slot4: null };
    expect(upgradePage({ works })).toEqual({
      works,
      blocks: [
        { tiles: { layout: "mosaic", slot1: 1, ...empty, slot5: 5 } },
        { tiles: { layout: "mosaic", slot1: 6, ...empty, slot5: 10 } },
      ],
    });
  });

  it("страницу с блоками (даже без единого) и пустую не трогает", () => {
    const saved = { works: { slot1: 1 }, blocks: [] };
    expect(upgradePage(saved)).toBe(saved);
    const empty = {};
    expect(upgradePage(empty)).toBe(empty);
  });
});
