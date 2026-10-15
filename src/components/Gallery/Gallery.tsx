"use client";

import {useState} from "react";
import LikeButton from "@/components/LikeButton/LikeButton";
import Lightbox from "@/components/Lightbox/Lightbox";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import type {PortfolioItem} from "@/data/portfolio";
import {useLikes} from "@/lib/useLikes";
import "./Gallery.css";

/** Работ на одной странице (сетка 3×3) */
const PAGE_SIZE = 9;

export default function Gallery({items}: { items: PortfolioItem[] }) {
    const {isLiked, toggle} = useLikes();
    const [page, setPage] = useState(0);
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    const pages = Math.ceil(items.length / PAGE_SIZE);
    const start = page * PAGE_SIZE;

    return (
        <>
            <div className="gallery">
                {items.slice(start, start + PAGE_SIZE).map((item, offset) => (
                    <figure className="gallery-item" key={item.id}>
                        <button
                            type="button"
                            className="gallery-open"
                            onClick={() => setOpenIndex(start + offset)}
                            aria-label={`Открыть «${item.title}»`}
                        >
                            <PortfolioPhoto item={item} sizes="(max-width: 680px) 33vw, 300px"/>
                        </button>
                        <LikeButton
                            variant="round"
                            className="gallery-like"
                            liked={isLiked(item.id)}
                            count={item.likes + (isLiked(item.id) ? 1 : 0)}
                            onToggle={() => toggle(item.id)}
                        />
                    </figure>
                ))}
            </div>

            {pages > 1 && (
                <nav className="gallery-pager line-divider" aria-label="Страницы портфолио">
                    <span className="gallery-dots">
                        {Array.from({length: pages}, (_, index) => (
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
