import type { CSSProperties } from "react";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import PortfolioViewerOpen from "@/components/PortfolioViewer/PortfolioViewerOpen";
import type { PortfolioItem } from "@/lib/content";
import { coverScale, mosaicTileSizes } from "@/lib/mosaic";
import { blockGrid, type NumberedBlock } from "@/lib/mosaicBlocks";
import "./WorksMosaic.css";

/** Мозаика работ: блоки один под другим, раскладки — как в админке (src/lib/mosaicBlocks.ts). Пустая
    ячейка остаётся прозрачной, блоки совсем без работ отсеивает content.ts. Клик открывает работу
    в ближайшем <PortfolioViewer> — его ставит страница, ячейки нумерует numberBlocks */
export default function WorksMosaic({
  blocks,
  eagerBlocks = 0,
}: {
  blocks: NumberedBlock<PortfolioItem>[];
  /** У скольких первых блоков грузить фото сразу: они в первом экране страницы */
  eagerBlocks?: number;
}) {
  return blocks.map(({ layout, mirrored, cells }, block) => {
    const grid = blockGrid(layout, mirrored);
    const eager = block < eagerBlocks;
    return (
      <div
        key={block}
        className="works-mosaic"
        style={grid.style}>
        {grid.tiles.map(({ area, ratio }, position) => {
          const cell = cells[position];
          const style: CSSProperties = {
            gridArea: area,
            aspectRatio: grid.fixedRows ? undefined : ratio,
          };
          // Ключ — место в сетке: одна работа может стоять в двух ячейках
          return cell ? (
            <PortfolioViewerOpen
              key={position}
              index={cell.index}
              className="works-mosaic-tile portfolio-card"
              aria-label={`Открыть «${cell.item.work.title}»`}
              style={style}>
              <PortfolioPhoto
                item={cell.item.work}
                crop={cell.item.crop}
                eager={eager}
                // Первая ячейка первого блока — самое крупное фото первого экрана (LCP)
                priority={eager && block === 0 && position === 0}
                sizes={mosaicTileSizes(
                  area,
                  grid.columns,
                  cell.item.crop.zoom * coverScale(cell.item.work.ratio, ratio),
                )}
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
