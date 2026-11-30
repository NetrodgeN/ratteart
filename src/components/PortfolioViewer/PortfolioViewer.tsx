"use client";

import { type ReactNode, useState } from "react";
import LikeButton from "@/components/LikeButton/LikeButton";
import Lightbox from "@/components/Lightbox/Lightbox";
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
  const [openIndex, setOpenIndex] = useState<number | null>(initialOpen ?? null);

  return (
    <PortfolioViewerContext value={setOpenIndex}>
      {children}
      {openIndex !== null && (
        <Lightbox
          items={items}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
          caption={(item) => item.type}
          actions={(item) => (
            <LikeButton
              liked={isLiked(item.id)}
              count={item.likes + (isLiked(item.id) ? 1 : 0)}
              onToggle={() => toggle(item.id)}
            />
          )}
        />
      )}
    </PortfolioViewerContext>
  );
}
