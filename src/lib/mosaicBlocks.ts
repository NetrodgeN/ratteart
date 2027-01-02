import type { Crop } from "@/lib/crop";
import { MOSAIC_COLUMNS, MOSAIC_LAYOUTS, type MosaicCell, numberCells } from "@/lib/mosaic";

/* Блоки мозаики: страница портфолио собирается из них в админке, на главной один блок «Мозаика».
   Раскладка — данные: новая появляется в админке и на сайте после записи в BLOCK_LAYOUTS
   (и миграции: список раскладок — enum в базе). Без зависимостей от Payload: модуль нужен и на клиенте */

type TileSpec = {
  /** grid-area «ряд / колонка / ряд / колонка» */
  area: string;
  /** Пропорции ячейки (ширина / высота) */
  ratio: number;
};

type LayoutSpec = {
  label: string;
  /** Ширины колонок в fr */
  columns: readonly number[];
  /** Ряды и пропорции всей сетки. Без них высоту задают пропорции ячеек */
  rows?: string;
  ratio?: string;
  /** Раскладка несимметрична: её можно отразить */
  mirrorable?: boolean;
  /** Ячейки по порядку slot1…slotN */
  tiles: readonly TileSpec[];
};

const inRow = (count: number, ratio: number): TileSpec[] =>
  Array.from({ length: count }, (_, index) => ({
    area: `1 / ${index + 1} / 2 / ${index + 2}`,
    ratio,
  }));

export const BLOCK_LAYOUTS = {
  mosaic: {
    label: "Мозаика",
    columns: MOSAIC_COLUMNS,
    rows: "4fr 1fr 0 5fr",
    ratio: "17 / 15",
    mirrorable: true,
    tiles: MOSAIC_LAYOUTS.a.map((area, index) => ({ area, ratio: index === 0 ? 2 : 2 / 3 })),
  },
  squares: { label: "Три квадрата", columns: [1, 1, 1], tiles: inRow(3, 1) },
  "big-square": {
    label: "Большой квадрат и два маленьких",
    columns: [1, 1, 1],
    mirrorable: true,
    tiles: [
      { area: "1 / 1 / 3 / 3", ratio: 1 },
      { area: "1 / 3 / 2 / 4", ratio: 1 },
      { area: "2 / 3 / 3 / 4", ratio: 1 },
    ],
  },
  landscapes: { label: "Две горизонтальные", columns: [1, 1], tiles: inRow(2, 3 / 2) },
  "landscape-portrait": {
    label: "Горизонтальная и вертикальная",
    columns: [2, 1],
    mirrorable: true,
    tiles: [
      { area: "1 / 1 / 2 / 2", ratio: 4 / 3 },
      { area: "1 / 2 / 2 / 3", ratio: 2 / 3 },
    ],
  },
  portraits: { label: "Три вертикальные", columns: [1, 1, 1], tiles: inRow(3, 3 / 4) },
  wide: { label: "Одна широкая", columns: [1], tiles: inRow(1, 2) },
} as const satisfies Record<string, LayoutSpec>;

export type BlockLayout = keyof typeof BLOCK_LAYOUTS;

export const BLOCK_LAYOUT_IDS = Object.keys(BLOCK_LAYOUTS) as BlockLayout[];
export const DEFAULT_LAYOUT: BlockLayout = "mosaic";
/** Больше ячеек ни в одной раскладке нет: столько полей slot и crop у блока в базе */
export const MAX_TILES = 5;
export const MAX_BLOCKS = 6;

export const toLayout = (value: unknown): BlockLayout =>
  BLOCK_LAYOUT_IDS.find((id) => id === value) ?? DEFAULT_LAYOUT;

/** Сетка блока для стилей. Отражение меняет местами колонки, порядок ячеек остаётся */
export function blockGrid(layout: BlockLayout, mirrored = false) {
  const spec: LayoutSpec = BLOCK_LAYOUTS[layout];
  const flip = mirrored && Boolean(spec.mirrorable);
  const columns = flip ? [...spec.columns].reverse() : spec.columns;
  const lastLine = columns.length + 1;
  return {
    columns,
    mirrorable: Boolean(spec.mirrorable),
    tiles: spec.tiles.map(({ area, ratio }) => {
      if (!flip) return { area, ratio };
      const [row, column, rowEnd, columnEnd] = area.split("/").map(Number);
      return {
        area: [row, lastLine + 1 - columnEnd, rowEnd, lastLine + 1 - column].join(" / "),
        ratio,
      };
    }),
    /** Для контейнера: grid-template-columns, grid-template-rows, aspect-ratio */
    style: {
      gridTemplateColumns: columns.map((fr) => `minmax(0, ${fr}fr)`).join(" "),
      gridTemplateRows: spec.rows,
      aspectRatio: spec.ratio,
    },
    /** Высоту ячейки задаёт сетка (true) или пропорции самой ячейки */
    fixedRows: Boolean(spec.rows),
  };
}

/** Работа в ячейке и её кадр */
export type MosaicTile<T> = { work: T; crop: Crop };
/** Блок с ячейками по порядку раскладки; null — пустая */
export type MosaicBlock<T> = {
  layout: BlockLayout;
  mirrored: boolean;
  tiles: (MosaicTile<T> | null)[];
};
/** Блок для сайта: у заполненных ячеек есть номер в просмотре */
export type NumberedBlock<T> = Omit<MosaicBlock<T>, "tiles"> & {
  cells: MosaicCell<MosaicTile<T>>[];
};

/** Сквозная нумерация работ во всех блоках. items — работы для просмотра в том же порядке */
export function numberBlocks<T>(blocks: readonly MosaicBlock<T>[]): {
  blocks: NumberedBlock<T>[];
  items: T[];
} {
  const { cells, items } = numberCells(blocks.flatMap((block) => block.tiles));
  let start = 0;
  return {
    blocks: blocks.map(({ tiles, ...block }) => {
      const own = cells.slice(start, start + tiles.length);
      start += tiles.length;
      return { ...block, cells: own };
    }),
    items: items.map((tile) => tile.work),
  };
}

export type SlotValue = number | null;

/** Работы при смене раскладки: переходят по порядку, лишние — в dropped. slots всегда MAX_TILES */
export function refitSlots(slots: readonly SlotValue[], layout: BlockLayout) {
  const size = BLOCK_LAYOUTS[layout].tiles.length;
  const works = slots.filter((work) => work !== null);
  return {
    slots: Array.from({ length: MAX_TILES }, (_, index): SlotValue =>
      index < size ? (works[index] ?? null) : null,
    ),
    dropped: works.slice(size),
  };
}

const SLOT_PATH = /^(pages\.(\d+)\.blocks\.\d+\.tiles)\.slot(\d+)$/;

/** Где уже стоят работы: id → номера частей ленты (с единицы), по одному на каждую ячейку.
    fields — состояние формы админки; ячейки сверх раскладки не считаем */
export function usedWorks(
  fields: Record<string, { value?: unknown } | undefined>,
): Record<number, number[]> {
  const used: Record<number, number[]> = {};
  for (const [path, field] of Object.entries(fields)) {
    const match = SLOT_PATH.exec(path);
    if (!match || typeof field?.value !== "number") continue;
    const layout = toLayout(fields[`${match[1]}.layout`]?.value);
    if (Number(match[3]) > BLOCK_LAYOUTS[layout].tiles.length) continue;
    (used[field.value] ??= []).push(Number(match[2]) + 1);
  }
  return used;
}

/** Страница прошлой версии сайта: 10 ячеек works вместо блоков */
type LegacyPage = { works?: Record<string, unknown> | null; blocks?: unknown };

/** Страница без блоков (сохранена из вкладки админки, открытой ещё до релиза) → два блока «Мозаика».
    Убрать вместе с полем works */
export function upgradePage<P extends LegacyPage>(page: P): P {
  const { works } = page;
  if (page.blocks !== undefined || !works) return page;
  const blocks = [0, 1].map((block) => ({
    tiles: {
      layout: DEFAULT_LAYOUT,
      ...Object.fromEntries(
        Array.from({ length: MAX_TILES }, (_, index) => [
          `slot${index + 1}`,
          works[`slot${block * MAX_TILES + index + 1}`] ?? null,
        ]),
      ),
    },
  }));
  return { ...page, blocks };
}
