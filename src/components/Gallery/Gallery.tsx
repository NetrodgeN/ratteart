"use client";

import { useState } from "react";
import LikeButton from "@/components/LikeButton/LikeButton";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import PortfolioViewer from "@/components/PortfolioViewer/PortfolioViewer";
import PortfolioViewerOpen from "@/components/PortfolioViewer/PortfolioViewerOpen";
import type { PortfolioItem } from "@/lib/content";
import { useLikes } from "@/lib/useLikes";
import "./Gallery.css";

/** Работ на одной странице (развеска 3×3) */
const PAGE_SIZE = 9;

export default function Gallery({
  items,
  initialOpen,
}: {
  items: PortfolioItem[];
  /** Индекс работы, открытой в просмотре сразу (ссылка /portfolio?work=<id>); сетка — на её странице */
  initialOpen?: number;
}) {
  const { isLiked, toggle } = useLikes();
  const [page, setPage] = useState(
    initialOpen === undefined ? 0 : Math.floor(initialOpen / PAGE_SIZE),
  );

  const pages = Math.ceil(items.length / PAGE_SIZE);
  const start = page * PAGE_SIZE;

  return (
    <PortfolioViewer
      items={items}
      initialOpen={initialOpen}>
      <div className="gallery">
        {items.slice(start, start + PAGE_SIZE).map((item, offset) => (
          <figure
            className="gallery-item"
            key={item.id}>
            <PortfolioViewerOpen
              index={start + offset}
              className="gallery-open"
              aria-label={`Открыть «${item.title}»`}>
              <span className="gallery-photo">
                <PortfolioPhoto
                  item={item}
                  // На высоком экране сразу видны два ряда по 3 — LCP может оказаться в любом из них
                  eager={offset < 6}
                  sizes="(max-width: 680px) 50vw, 320px"
                />
              </span>
            </PortfolioViewerOpen>
            {/* Этикетка работы, как в зале: название, категория и сердечко */}
            <figcaption className="gallery-label">
              <span>
                <b>{item.title}</b> {item.type}
              </span>
              <LikeButton
                variant="round"
                className="gallery-like"
                liked={isLiked(item.id)}
                count={item.likes + (isLiked(item.id) ? 1 : 0)}
                onToggle={() => toggle(item.id)}
              />
            </figcaption>
          </figure>
        ))}
      </div>

      {pages > 1 && (
        <nav
          className="gallery-pager line-divider"
          aria-label="Страницы портфолио">
          <span className="gallery-dots">
            {Array.from({ length: pages }, (_, index) => (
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
