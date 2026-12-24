"use client";

import { useState } from "react";
import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import WorksMosaic from "@/components/WorksMosaic/WorksMosaic";
import type { PortfolioItem } from "@/lib/content";
import { PORTFOLIO_MOSAIC, mosaicSlots, numberCells } from "@/lib/mosaic";
import "./PortfolioMosaic.css";

/** Ячеек на одной странице */
const PAGE_SIZE = mosaicSlots(PORTFOLIO_MOSAIC).length;

/** Портфолио: страницы мозаики из админки, листаются точками. Просмотр листает работы всех страниц */
export default function PortfolioMosaic({
  pages,
  openWork,
}: {
  pages: (PortfolioItem | null)[][];
  /** Работа из ссылки /portfolio?work=<id> — открыть сразу. Если её нет в мозаике, она всё равно
      откроется в просмотре */
  openWork?: PortfolioItem;
}) {
  // Ячейки всех страниц подряд: номера в просмотре сквозные
  const { cells, items } = numberCells(pages.flatMap((page) => fillPage(page)));
  const foundAt = openWork ? items.findIndex((item) => item.id === openWork.id) : -1;
  const viewerItems = openWork && foundAt < 0 ? [...items, openWork] : items;
  const initialOpen = !openWork ? undefined : foundAt >= 0 ? foundAt : items.length;
  const initialCell = foundAt >= 0 ? cells.findIndex((cell) => cell?.index === foundAt) : -1;

  const [selected, setPage] = useState(initialCell >= 0 ? Math.floor(initialCell / PAGE_SIZE) : 0);
  // Страниц могло стать меньше: превью из админки перечитывает страницу (router.refresh), а выбор
  // остаётся прежним. Тогда показываем последнюю; если страница на месте, выбор сохраняется
  const page = Math.min(selected, Math.max(pages.length - 1, 0));

  return (
    <PortfolioViewer
      items={viewerItems}
      initialOpen={initialOpen}>
      <WorksMosaic
        cells={cells.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)}
        layouts={PORTFOLIO_MOSAIC}
        eager={page === 0}
      />

      {pages.length > 1 && (
        <nav
          className="portfolio-mosaic-pager line-divider"
          aria-label="Страницы портфолио">
          <span className="portfolio-mosaic-dots">
            {pages.map((_, index) => (
              <button
                type="button"
                key={index}
                className={index === page ? "active" : ""}
                aria-label={`Страница ${index + 1}`}
                aria-current={index === page ? "page" : undefined}
                onClick={() => setPage(index)}
              />
            ))}
          </span>
        </nav>
      )}
    </PortfolioViewer>
  );
}

/** Страница ровно из PAGE_SIZE ячеек: последняя страница из портфолио по порядку бывает короче */
const fillPage = (page: (PortfolioItem | null)[]) =>
  Array.from({ length: PAGE_SIZE }, (_, index) => page[index] ?? null);
