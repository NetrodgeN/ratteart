/* Раскладка «Мозаика»: блок из 5 ячеек на сетке 3×4 (колонки 6fr 6fr 5fr, ряды 4fr 1fr 0 5fr),
   у каждой ячейки своя grid-area. Остальные раскладки и сборка блоков — src/lib/mosaicBlocks.ts.
   Без зависимостей от Payload — модуль попадает и в клиентский код */

/** Раскладки блока: слева сверху широкая 2:1, под ней две вертикальные 2:3,
    справа узкая колонка из двух вертикальных 2:3 */
export const MOSAIC_LAYOUTS = {
  a: ["1 / 1 / 2 / 3", "1 / 3 / 3 / 4", "3 / 3 / 5 / 4", "2 / 1 / 5 / 2", "2 / 2 / 5 / 3"],
} as const satisfies Record<string, readonly string[]>;

export type MosaicLayout = keyof typeof MOSAIC_LAYOUTS;

/** Колонки «Мозаики» в fr */
export const MOSAIC_COLUMNS: readonly number[] = [6, 6, 5];
/** Ширина мозаики — как у страницы (--page-width и --page-gutter в globals.css): весь экран минус поля
    с двух сторон, но не больше 1120px */
const MOSAIC_MAX_WIDTH = 1120;
const PAGE_GUTTERS = 2 * 24;

/** sizes для фото в ячейке: её доля ширины мозаики (по колонкам из grid-area «ряд / колонка / ряд / колонка»).
    Иначе браузер качает каждое фото под самую широкую ячейку — на телефоне в 3–8 раз больше нужного.
    Поля вычитаем: с ними ячейке на телефоне чуть-чуть не хватало файла 384px, и приходил 640px.
    scale — во сколько раз фото шире ячейки (coverScale и масштаб кадра): ему нужен файл крупнее.
    Зазоры не вычитаем и округляем вверх: не меньше настоящей ширины */
export function mosaicTileSizes(area: string, columns = MOSAIC_COLUMNS, scale = 1): string {
  const sum = (widths: readonly number[]) => widths.reduce((total, fr) => total + fr, 0);
  const [, columnStart, , columnEnd] = area.split("/").map(Number);
  const share = (sum(columns.slice(columnStart - 1, columnEnd - 1)) / sum(columns)) * scale;
  const fluid = `calc((100vw - ${PAGE_GUTTERS}px) * ${Math.ceil(share * 1000) / 1000})`;
  return `(max-width: ${MOSAIC_MAX_WIDTH + PAGE_GUTTERS}px) ${fluid}, ${Math.ceil(share * MOSAIC_MAX_WIDTH)}px`;
}

/** Во сколько раз фото шире рамки, которую закрывает целиком (object-fit: cover): у фото шире рамки
    по пропорциям обрезаны бока. Пропорции — ширина / высота */
export const coverScale = (photoRatio: number, frameRatio: number) =>
  Math.max(1, photoRatio / frameRatio);

/** Ячеек в одном блоке */
export const MOSAIC_BLOCK_SIZE = 5;

/** Главная: один блок */
export const HOME_MOSAIC: MosaicLayout[] = ["a"];

/** Страница портфолио до блоков: 10 ячеек скрытого поля works (src/globals/PortfolioPage.ts) */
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
