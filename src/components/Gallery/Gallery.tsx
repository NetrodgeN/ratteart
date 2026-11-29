"use client";

import { useState } from "react";
import LikeButton from "@/components/LikeButton/LikeButton";
import Lightbox from "@/components/Lightbox/Lightbox";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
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
  /** Индекс работы, открытой в просмотре сразу (переход с главной); сетка — на её странице */
  initialOpen?: number;
}) {
  const { isLiked, toggle } = useLikes();
  const [page, setPage] = useState(
    initialOpen === undefined ? 0 : Math.floor(initialOpen / PAGE_SIZE),
  );
  const [openIndex, setOpenIndex] = useState<number | null>(initialOpen ?? null);

  const pages = Math.ceil(items.length / PAGE_SIZE);
  const start = page * PAGE_SIZE;

  return (
    <>
      <div className="gallery">
        {items.slice(start, start + PAGE_SIZE).map((item, offset) => (
          <figure
            className="gallery-item"
            key={item.id}>
            <button
              type="button"
              className="gallery-open"
              onClick={() => setOpenIndex(start + offset)}
              aria-label={`Открыть «${item.title}»`}>
              <span className="gallery-photo">
                <PortfolioPhoto
                  item={item}
                  sizes="(max-width: 680px) 50vw, 320px"
                />
              </span>
            </button>
            {/* Этикетка работы, как в зале: название, категория и сердечко */}
            <figcaption className="gallery-label">
              <span>
                <b>{item.title}</b>
                {item.type}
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

      {openIndex !== null && (
        <Lightbox
          items={items}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
          isLiked={isLiked}
          onToggleLike={toggle}
        />
      )}
    </>
  );
}
