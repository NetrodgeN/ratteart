"use client";

import { useState } from "react";
import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import WorksMosaic from "@/components/WorksMosaic/WorksMosaic";
import type { PortfolioItem } from "@/lib/content";
import { type MosaicBlock, numberBlocks } from "@/lib/mosaicBlocks";
import "./PortfolioMosaic.css";

/** Портфолио: страницы мозаики из админки, листаются точками. Просмотр листает работы всех страниц */
export default function PortfolioMosaic({
  pages,
  openWork,
}: {
  pages: MosaicBlock<PortfolioItem>[][];
  /** Работа из ссылки /portfolio?work=<id> — открыть сразу. Если её нет в мозаике, она всё равно
      откроется в просмотре */
  openWork?: PortfolioItem;
}) {
  // Блоки всех страниц подряд: номера в просмотре сквозные
  const { blocks, items } = numberBlocks(pages.flat());
  /** Номер первого блока каждой страницы */
  const starts = pages.map((_, index) => pages.slice(0, index).flat().length);
  const foundAt = openWork ? items.findIndex((item) => item.id === openWork.id) : -1;
  const viewerItems = openWork && foundAt < 0 ? [...items, openWork] : items;
  const initialOpen = !openWork ? undefined : foundAt >= 0 ? foundAt : items.length;
  const initialBlock = blocks.findIndex(({ cells }) =>
    cells.some((cell) => cell?.index === foundAt),
  );

  // Последняя страница, которая начинается не позже этого блока; блока нет (−1) — первая
  const initialPage = starts.filter((start) => start <= initialBlock).length - 1;

  const [selected, setPage] = useState(Math.max(initialPage, 0));
  // Страниц могло стать меньше: превью из админки перечитывает страницу (router.refresh), а выбор
  // остаётся прежним. Тогда показываем последнюю; если страница на месте, выбор сохраняется
  const page = Math.min(selected, Math.max(pages.length - 1, 0));

  return (
    <PortfolioViewer
      items={viewerItems}
      initialOpen={initialOpen}>
      <WorksMosaic
        blocks={blocks.slice(starts[page], starts[page + 1])}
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
