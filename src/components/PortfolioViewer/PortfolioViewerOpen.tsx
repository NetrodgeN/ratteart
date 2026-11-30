"use client";

import type { ReactNode } from "react";
import { useOpenWork } from "./PortfolioViewerContext";

/** Кнопка, открывающая работу в ближайшем <PortfolioViewer>. Вид задаёт className, содержимое — children */
export default function PortfolioViewerOpen({
  index,
  className,
  children,
  "aria-label": ariaLabel,
}: {
  /** Индекс работы в items у PortfolioViewer */
  index: number;
  className?: string;
  children: ReactNode;
  "aria-label"?: string;
}) {
  const open = useOpenWork();
  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      onClick={() => open(index)}>
      {children}
    </button>
  );
}
