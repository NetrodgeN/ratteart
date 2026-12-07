"use client";

import type { ReactNode } from "react";
import OrderLikeThis from "@/components/OrderLikeThis/OrderLikeThis";
import { useLightbox } from "@/components/Lightbox/useLightbox";
import type { PortfolioItem } from "@/lib/content";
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
  const { open, lightbox } = useLightbox(items, {
    initialOpen,
    caption: (item) => item.type,
    // Лайки скрыты до общего счётчика на бэкенде: сейчас они только в браузере посетителя.
    // LikeButton и useLikes остаются — вернуть их сюда, когда появится API
    actions: (item) => <OrderLikeThis item={item} />,
  });

  return (
    <PortfolioViewerContext value={open}>
      {children}
      {lightbox}
    </PortfolioViewerContext>
  );
}
