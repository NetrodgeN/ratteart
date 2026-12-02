/* Мозаика работ: блоки по 6 ячеек на сетке 7×8, у каждой ячейки своя grid-area.
   Общая для сайта (WorksMosaic) и админки (MosaicField), чтобы раскладка совпадала.
   Без зависимостей от Payload — модуль попадает и в клиентский код */

/** Раскладки блока. b — зеркало a, но широкая нижняя ячейка — четвёртая, а не пятая */
export const MOSAIC_LAYOUTS = {
  a: [
    "1 / 1 / 5 / 4",
    "1 / 4 / 5 / 6",
    "1 / 6 / 6 / 8",
    "5 / 1 / 9 / 3",
    "5 / 3 / 9 / 6",
    "6 / 6 / 9 / 8",
  ],
  b: [
    "1 / 5 / 5 / 8",
    "1 / 3 / 5 / 5",
    "1 / 1 / 6 / 3",
    "5 / 3 / 9 / 6",
    "5 / 6 / 9 / 8",
    "6 / 1 / 9 / 3",
  ],
} as const satisfies Record<string, readonly string[]>;

export type MosaicLayout = keyof typeof MOSAIC_LAYOUTS;

/** Ячеек в одном блоке */
export const MOSAIC_BLOCK_SIZE = 6;

/** Главная: один блок */
export const HOME_MOSAIC: MosaicLayout[] = ["a"];

/** Страница портфолио: блок a, под ним b — 12 работ */
export const PORTFOLIO_MOSAIC: MosaicLayout[] = ["a", "b"];

/** Имена полей ячеек в Payload: slot1 … slotN */
export const mosaicSlots = (layouts: readonly MosaicLayout[]) =>
  Array.from({ length: layouts.length * MOSAIC_BLOCK_SIZE }, (_, index) => `slot${index + 1}`);

/** Заполненная ячейка: работа и её номер в просмотре (PortfolioViewer); null — пустая ячейка */
export type MosaicCell<T> = { item: T; index: number } | null;

/** Нумерует заполненные ячейки подряд, пропуская пустые. items — работы для просмотра в том же порядке */
export function numberCells<T>(slots: readonly (T | null)[]): {
  cells: MosaicCell<T>[];
  items: T[];
} {
  const items: T[] = [];
  const cells = slots.map((item) => {
    if (item === null) return null;
    items.push(item);
    return { item, index: items.length - 1 };
  });
  return { cells, items };
}
