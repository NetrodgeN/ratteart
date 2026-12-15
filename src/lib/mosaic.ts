/* Мозаика работ: блоки по 5 ячеек на сетке 3×4 (колонки 6fr 6fr 5fr, ряды 4fr 1fr 0 5fr),
   у каждой ячейки своя grid-area. Общая для сайта (WorksMosaic) и админки (MosaicField),
   чтобы раскладка совпадала. Без зависимостей от Payload — модуль попадает и в клиентский код */

/** Раскладки блока: слева сверху широкая 2:1, под ней две вертикальные 2:3,
    справа узкая колонка из двух вертикальных 2:3 */
export const MOSAIC_LAYOUTS = {
  a: ["1 / 1 / 2 / 3", "1 / 3 / 3 / 4", "3 / 3 / 5 / 4", "2 / 1 / 5 / 2", "2 / 2 / 5 / 3"],
} as const satisfies Record<string, readonly string[]>;

export type MosaicLayout = keyof typeof MOSAIC_LAYOUTS;

/** Ячеек в одном блоке */
export const MOSAIC_BLOCK_SIZE = 5;

/** Главная: один блок */
export const HOME_MOSAIC: MosaicLayout[] = ["a"];

/** Страница портфолио: два блока один под другим — 10 работ */
export const PORTFOLIO_MOSAIC: MosaicLayout[] = ["a", "a"];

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
