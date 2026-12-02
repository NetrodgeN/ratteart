import type { CSSProperties } from "react";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import PortfolioViewerOpen from "@/components/PortfolioViewer/PortfolioViewerOpen";
import type { PortfolioItem } from "@/lib/content";
import { SHOWCASE_AREAS, SHOWCASE_SIZE } from "@/globals/Home";
import "./Showcase.css";

/** Мозаика работ на главной. Работы выбираются в админке («Главная»); клик открывает просмотр здесь же.
    Раскладка 7×8 (SHOWCASE_AREAS, та же в админке) рассчитана ровно на SHOWCASE_SIZE работ, при другом числе — простая сетка */
export default function Showcase({ items }: { items: PortfolioItem[] }) {
  const mosaic = items.length === SHOWCASE_SIZE;
  return (
    <PortfolioViewer items={items}>
      <div className={mosaic ? "showcase showcase--mosaic" : "showcase"}>
        {items.map((item, index) => (
          <PortfolioViewerOpen
            key={item.id}
            index={index}
            className="showcase-tile portfolio-card"
            aria-label={`Открыть «${item.title}»`}
            style={mosaic ? ({ "--area": SHOWCASE_AREAS[index] } as CSSProperties) : undefined}>
            <PortfolioPhoto
              item={item}
              sizes="(max-width: 680px) 100vw, 480px"
            />
          </PortfolioViewerOpen>
        ))}
      </div>
    </PortfolioViewer>
  );
}
