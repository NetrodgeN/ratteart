import type { CSSProperties } from "react";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import PortfolioViewerOpen from "@/components/PortfolioViewer/PortfolioViewerOpen";
import type { PortfolioItem } from "@/lib/content";
import {
  MOSAIC_BLOCK_SIZE,
  MOSAIC_LAYOUTS,
  type MosaicCell,
  type MosaicLayout,
  mosaicTileSizes,
} from "@/lib/mosaic";
import "./WorksMosaic.css";

/** Мозаика работ: блоки по 5 ячеек в раскладках layouts (как в админке). Пустая ячейка остаётся
    прозрачной, блок без единой работы не выводится. Клик открывает работу в ближайшем
    <PortfolioViewer> — его ставит страница, cells нумерует numberCells */
export default function WorksMosaic({
  cells,
  layouts,
  eager = false,
}: {
  cells: MosaicCell<PortfolioItem>[];
  layouts: readonly MosaicLayout[];
  /** Грузить фото сразу: мозаика в первом экране страницы */
  eager?: boolean;
}) {
  return layouts.map((layout, block) => {
    const blockCells = cells.slice(block * MOSAIC_BLOCK_SIZE, (block + 1) * MOSAIC_BLOCK_SIZE);
    if (!blockCells.some(Boolean)) return null;
    return (
      <div
        key={block}
        className="works-mosaic">
        {MOSAIC_LAYOUTS[layout].map((area, position) => {
          const cell = blockCells[position];
          const style = { "--area": area } as CSSProperties;
          // Ключ — место в сетке: одна работа может стоять в двух ячейках
          return cell ? (
            <PortfolioViewerOpen
              key={position}
              index={cell.index}
              className="works-mosaic-tile portfolio-card"
              aria-label={`Открыть «${cell.item.title}»`}
              style={style}>
              <PortfolioPhoto
                item={cell.item}
                eager={eager}
                // Широкая ячейка первого блока — самое крупное фото первого экрана (LCP)
                priority={eager && block === 0 && position === 0}
                sizes={mosaicTileSizes(area)}
              />
            </PortfolioViewerOpen>
          ) : (
            <span
              key={position}
              className="works-mosaic-tile works-mosaic-tile--empty"
              style={style}
            />
          );
        })}
      </div>
    );
  });
}
