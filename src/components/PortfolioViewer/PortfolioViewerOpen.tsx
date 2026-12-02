"use client";

import type { CSSProperties, ReactNode } from "react";
import { useOpenWork } from "./PortfolioViewerContext";

/** Кнопка, открывающая работу в ближайшем <PortfolioViewer>. Вид задаёт className, содержимое — children */
export default function PortfolioViewerOpen({
  index,
  className,
  style,
  children,
  "aria-label": ariaLabel,
}: {
  /** Индекс работы в items у PortfolioViewer */
  index: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  "aria-label"?: string;
}) {
  const open = useOpenWork();
  return (
    <button
      type="button"
      className={className}
      style={style}
      aria-label={ariaLabel}
      onClick={() => open(index)}>
      {children}
    </button>
  );
}
