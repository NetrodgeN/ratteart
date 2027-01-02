import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import WorksMosaic from "@/components/WorksMosaic/WorksMosaic";
import type { PortfolioItem } from "@/lib/content";
import { type MosaicBlock, numberBlocks } from "@/lib/mosaicBlocks";

/** Столько блоков может попасть в первый экран: их фото грузятся сразу, остальные — когда до них докрутят */
const EAGER_BLOCKS = 2;

/** Портфолио: все блоки мозаики одной лентой. Просмотр листает работы всей ленты */
export default function PortfolioMosaic({
  blocks,
  openWork,
}: {
  blocks: MosaicBlock<PortfolioItem>[];
  /** Работа из ссылки /portfolio?work=<id> — открыть сразу. Если её нет в мозаике, она всё равно
      откроется в просмотре */
  openWork?: PortfolioItem;
}) {
  const { blocks: numbered, items } = numberBlocks(blocks);
  const foundAt = openWork ? items.findIndex((item) => item.id === openWork.id) : -1;
  const viewerItems = openWork && foundAt < 0 ? [...items, openWork] : items;
  const initialOpen = !openWork ? undefined : foundAt >= 0 ? foundAt : items.length;

  return (
    <PortfolioViewer
      items={viewerItems}
      initialOpen={initialOpen}>
      <WorksMosaic
        blocks={numbered}
        eagerBlocks={EAGER_BLOCKS}
      />
    </PortfolioViewer>
  );
}
