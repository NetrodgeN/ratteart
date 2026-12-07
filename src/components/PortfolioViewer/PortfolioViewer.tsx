"use client";

import type { ReactNode } from "react";
import LikeButton from "@/components/LikeButton/LikeButton";
import OrderLikeThis from "@/components/OrderLikeThis/OrderLikeThis";
import { useLightbox } from "@/components/Lightbox/useLightbox";
import type { PortfolioItem } from "@/lib/content";
import { useLikes } from "@/lib/useLikes";
import { PortfolioViewerContext } from "./PortfolioViewerContext";

/** Просмотр работ портфолио поверх любой страницы. Внутри открывают работу кнопкой <PortfolioViewerOpen index={...}>
    (или useOpenWork); листаются работы из items в их порядке */
export default function PortfolioViewer({
  items,
  initialOpen,
  children,
}: {
  items: PortfolioItem[];
  /** Индекс работы, открытой сразу (ссылка /portfolio?work=<id>) */
  initialOpen?: number;
  children: ReactNode;
}) {
  const { isLiked, toggle } = useLikes();
  const { open, lightbox } = useLightbox(items, {
    initialOpen,
    caption: (item) => item.type,
    actions: (item) => (
      <>
        <OrderLikeThis item={item} />
        <LikeButton
          liked={isLiked(item.id)}
          count={item.likes + (isLiked(item.id) ? 1 : 0)}
          onToggle={() => toggle(item.id)}
        />
      </>
    ),
  });

  return (
    <PortfolioViewerContext value={open}>
      {children}
      {lightbox}
    </PortfolioViewerContext>
  );
}
